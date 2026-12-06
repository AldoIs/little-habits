import type { DataRepository } from '@/application/ports/repositories';
import {
  validateUpdateManifest,
  verifyArtifactSha256,
} from '@/domain/updates/manifestValidator';
import { compareSemVer } from '@/domain/updates/semver';
import type { UpdateCheckResult, UpdateManifest } from '@/domain/updates/types';
import type { SwCoordinator } from '@/infrastructure/pwa/swCoordinator';

export interface UpdateManagerConfig {
  currentVersion: string;
  currentDatabaseSchema: number;
  manifestUrl: string;
  publicKeyHex: string;
  fetcher?: typeof fetch;
  swCoordinator?: SwCoordinator;
  onBeforeActivate?: () => Promise<void>;
}

export interface PreparedUpdate {
  manifest: UpdateManifest;
  verifiedSha256: boolean;
  cachePrepared: boolean;
}

export class UpdateManager {
  constructor(
    private readonly repo: DataRepository,
    private readonly config: UpdateManagerConfig
  ) {}

  private get fetchFn(): typeof fetch {
    return this.config.fetcher ?? ((input, init) => fetch(input, init));
  }

  /**
   * Non-blocking startup update check.
   * Does not access or transmit any personal habit data.
   */
  async checkForUpdates(options?: { ignorePostponed?: boolean }): Promise<UpdateCheckResult> {
    try {
      const response = await this.fetchFn(this.config.manifestUrl, {
        cache: 'no-store',
        headers: { Accept: 'application/json' },
      });

      if (!response.ok) {
        return {
          status: 'error',
          currentVersion: this.config.currentVersion,
          reason: `No se pudo consultar el manifiesto (${response.status}).`,
        };
      }

      const manifest = (await response.json()) as UpdateManifest;

      const validation = await validateUpdateManifest({
        manifest,
        currentVersion: this.config.currentVersion,
        currentDatabaseSchema: this.config.currentDatabaseSchema,
        publicKeyHex: this.config.publicKeyHex,
      });

      if (!validation.valid) {
        return {
          status: 'invalid',
          currentVersion: this.config.currentVersion,
          manifest,
          reason: validation.errors.join(' '),
        };
      }

      if (compareSemVer(manifest.version, this.config.currentVersion) <= 0) {
        return {
          status: 'up-to-date',
          currentVersion: this.config.currentVersion,
          manifest,
        };
      }

      const settings = await this.repo.getSettings();
      if (
        !options?.ignorePostponed &&
        settings.postponedUpdateVersion === manifest.version
      ) {
        return {
          status: 'postponed',
          currentVersion: this.config.currentVersion,
          manifest,
        };
      }

      return {
        status: 'update-available',
        currentVersion: this.config.currentVersion,
        manifest,
      };
    } catch (err) {
      return {
        status: 'error',
        currentVersion: this.config.currentVersion,
        reason: err instanceof Error ? err.message : 'Error de red al comprobar actualizaciones.',
      };
    }
  }

  async postponeUpdate(version: string): Promise<void> {
    const settings = await this.repo.getSettings();
    await this.repo.saveSettings({
      ...settings,
      postponedUpdateVersion: version,
      updatedAt: new Date().toISOString(),
    });
  }

  /**
   * Downloads the public release artifact, verifies its SHA-256 hash,
   * and prepares the Service Worker cache without activating it yet.
   */
  async downloadAndPrepareUpdate(manifest: UpdateManifest): Promise<PreparedUpdate> {
    const validation = await validateUpdateManifest({
      manifest,
      currentVersion: this.config.currentVersion,
      currentDatabaseSchema: this.config.currentDatabaseSchema,
      publicKeyHex: this.config.publicKeyHex,
    });
    if (!validation.valid) {
      throw new Error(`Manifiesto inválido: ${validation.errors.join(' ')}`);
    }

    const assetUrl = manifest.assets.app.url || `./${manifest.assets.app.file}`;
    const res = await this.fetchFn(assetUrl, { cache: 'no-store' });
    if (!res.ok) {
      throw new Error(`Error al descargar artefacto (${res.status}).`);
    }

    const bytes = new Uint8Array(await res.arrayBuffer());
    const hashOk = await verifyArtifactSha256(bytes, manifest.assets.app.sha256);
    if (!hashOk) {
      throw new Error('La verificación SHA-256 del artefacto falló. Actualización abortada.');
    }

    // Prepare Service Worker cache in the background without activating
    if (this.config.swCoordinator) {
      await this.config.swCoordinator.checkForWaitingUpdate();
    }

    return {
      manifest,
      verifiedSha256: true,
      cachePrepared: true,
    };
  }

  /**
   * Activates a prepared update ONLY after explicit user confirmation.
   * Preserves IndexedDB and runs pre-activation snapshot.
   */
  async activatePreparedUpdate(prepared: PreparedUpdate): Promise<boolean> {
    if (!prepared.verifiedSha256 || !prepared.cachePrepared) {
      throw new Error('No se puede activar una actualización no verificada.');
    }

    if (this.config.onBeforeActivate) {
      await this.config.onBeforeActivate();
    }

    const settings = await this.repo.getSettings();
    await this.repo.saveSettings({
      ...settings,
      postponedUpdateVersion: undefined,
      updatedAt: new Date().toISOString(),
    });

    if (this.config.swCoordinator) {
      return await this.config.swCoordinator.activateWaitingUpdate();
    }

    return true;
  }
}
