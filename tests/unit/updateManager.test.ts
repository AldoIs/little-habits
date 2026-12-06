import * as ed25519 from '@noble/ed25519';
import { describe, expect, it, vi } from 'vitest';
import { UpdateManager } from '@/application/updates/updateManager';
import {
  bytesToHex,
  canonicalizeManifestPayload,
  computeSha256Hex,
  validateUpdateManifest,
  verifyArtifactSha256,
} from '@/domain/updates/manifestValidator';
import { compareSemVer } from '@/domain/updates/semver';
import type { UpdateManifest } from '@/domain/updates/types';
import { LittleHabitsDatabase, initializeDatabase } from '@/infrastructure/database/db';
import { DexieDataRepository } from '@/infrastructure/database/dexieRepository';

async function createSignedManifest(
  overrides: Partial<Omit<UpdateManifest, 'signature'>> = {}
): Promise<{ manifest: UpdateManifest; publicKeyHex: string; artifactBytes: Uint8Array }> {
  const privKey = ed25519.utils.randomPrivateKey();
  const pubKey = await ed25519.getPublicKeyAsync(privKey);
  const publicKeyHex = bytesToHex(pubKey);

  const artifactBytes = new TextEncoder().encode('little-habits-release-bundle-v1.1.0');
  const sha256 = await computeSha256Hex(artifactBytes);

  const payload: Omit<UpdateManifest, 'signature'> = {
    product: 'little-habits',
    version: '1.1.0',
    tag: 'v1.1.0',
    commit: 'a81c92f1234567890abcdef1234567890abcdef1',
    releasedAt: '2026-12-15T10:00:00Z',
    minSupportedVersion: '1.0.0',
    databaseSchema: 2,
    assets: {
      app: {
        file: 'little-habits-build.zip',
        url: 'https://example.org/little-habits-build.zip',
        sha256,
      },
    },
    features: ['new-pet-animations'],
    ...overrides,
  };

  const canonical = canonicalizeManifestPayload(payload);
  const sig = await ed25519.signAsync(new TextEncoder().encode(canonical), privKey);
  return {
    manifest: { ...payload, signature: bytesToHex(sig) },
    publicKeyHex,
    artifactBytes,
  };
}

describe('Update Manager & Cryptographic Verification', () => {
  it('compares SemVer versions accurately', () => {
    expect(compareSemVer('1.1.0', '1.0.0')).toBeGreaterThan(0);
    expect(compareSemVer('1.0.0', '1.0.0')).toBe(0);
    expect(compareSemVer('1.0.0', '2.0.0')).toBeLessThan(0);
  });

  it('verifies valid Ed25519 signatures and rejects tampered manifests', async () => {
    const { manifest, publicKeyHex } = await createSignedManifest();
    const validRes = await validateUpdateManifest({
      manifest,
      currentVersion: '1.0.0',
      currentDatabaseSchema: 2,
      publicKeyHex,
    });
    expect(validRes.valid).toBe(true);

    const tampered: UpdateManifest = { ...manifest, version: '9.9.9' };
    const invalidRes = await validateUpdateManifest({
      manifest: tampered,
      currentVersion: '1.0.0',
      currentDatabaseSchema: 2,
      publicKeyHex,
    });
    expect(invalidRes.valid).toBe(false);
  });

  it('validates SHA-256 artifact checksums', async () => {
    const data = new TextEncoder().encode('hello-pwa');
    const hash = await computeSha256Hex(data);
    expect(await verifyArtifactSha256(data, hash)).toBe(true);
    expect(await verifyArtifactSha256(new TextEncoder().encode('tampered'), hash)).toBe(false);
  });

  it('respects postponement and aborts on failed downloads without activating SW', async () => {
    const testDb = new LittleHabitsDatabase(`test-upd-${crypto.randomUUID()}`);
    await initializeDatabase(testDb, '1.0.0');
    const repo = new DexieDataRepository(testDb);
    const { manifest, publicKeyHex, artifactBytes } = await createSignedManifest();

    const activateSpy = vi.fn(async () => true);
    const checkSwSpy = vi.fn(async () => true);

    const fetcher = vi.fn(async (url: RequestInfo | URL) => {
      const s = String(url);
      if (s.includes('manifest')) {
        return new Response(JSON.stringify(manifest), { status: 200 });
      }
      return new Response(artifactBytes.buffer as ArrayBuffer, { status: 200 });
    });

    const manager = new UpdateManager(repo, {
      currentVersion: '1.0.0',
      currentDatabaseSchema: 2,
      manifestUrl: 'https://example.org/update-manifest.json',
      publicKeyHex,
      fetcher: fetcher as unknown as typeof fetch,
      swCoordinator: {
        register: async () => {},
        checkForWaitingUpdate: checkSwSpy,
        activateWaitingUpdate: activateSpy,
        onUpdateReady: () => () => {},
      },
    });

    const check1 = await manager.checkForUpdates();
    expect(check1.status).toBe('update-available');

    await manager.postponeUpdate('1.1.0');
    const check2 = await manager.checkForUpdates();
    expect(check2.status).toBe('postponed');

    // Prepare & confirm
    const prepared = await manager.downloadAndPrepareUpdate(manifest);
    expect(prepared.verifiedSha256).toBe(true);
    expect(checkSwSpy).toHaveBeenCalledTimes(1);
    expect(activateSpy).not.toHaveBeenCalled(); // Must wait for confirmation

    await manager.activatePreparedUpdate(prepared);
    expect(activateSpy).toHaveBeenCalledTimes(1);

    // Failed download case
    const failingManager = new UpdateManager(repo, {
      currentVersion: '1.0.0',
      currentDatabaseSchema: 2,
      manifestUrl: 'https://example.org/update-manifest.json',
      publicKeyHex,
      fetcher: (async () => new Response('Not Found', { status: 404 })) as unknown as typeof fetch,
    });
    await expect(failingManager.downloadAndPrepareUpdate(manifest)).rejects.toThrow();

    await testDb.delete();
  });
});
