import * as ed25519 from '@noble/ed25519';
import { compareSemVer, isValidSemVer } from './semver';
import { PRODUCT_ID, type UpdateManifest } from './types';

export interface ManifestValidationResult {
  valid: boolean;
  errors: string[];
}

/**
 * Deterministic canonical JSON stringification for signing & verifying manifests.
 * Excludes the `signature` field.
 */
export function canonicalizeManifestPayload(manifest: Omit<UpdateManifest, 'signature'>): string {
  const sortValue = (val: unknown): unknown => {
    if (Array.isArray(val)) {
      return val.map(sortValue);
    }
    if (val !== null && typeof val === 'object') {
      const sorted: Record<string, unknown> = {};
      for (const key of Object.keys(val as Record<string, unknown>).sort()) {
        if (key === 'signature') continue;
        const v = (val as Record<string, unknown>)[key];
        if (v !== undefined) {
          sorted[key] = sortValue(v);
        }
      }
      return sorted;
    }
    return val;
  };
  return JSON.stringify(sortValue(manifest));
}

export function hexToBytes(hex: string): Uint8Array {
  const clean = hex.trim().toLowerCase();
  if (!/^[0-9a-f]+$/.test(clean) || clean.length % 2 !== 0) {
    throw new Error('Invalid hex string');
  }
  const bytes = new Uint8Array(clean.length / 2);
  for (let i = 0; i < bytes.length; i++) {
    bytes[i] = parseInt(clean.slice(i * 2, i * 2 + 2), 16);
  }
  return bytes;
}

export function bytesToHex(bytes: Uint8Array): string {
  return Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

export async function verifyEd25519ManifestSignature(
  manifest: UpdateManifest,
  publicKeyHex: string
): Promise<boolean> {
  try {
    if (!manifest.signature || !publicKeyHex) return false;
    const { signature, ...payload } = manifest;
    const canonical = canonicalizeManifestPayload(payload);
    const messageBytes = new TextEncoder().encode(canonical);
    const sigBytes = hexToBytes(signature);
    const pubBytes = hexToBytes(publicKeyHex);
    return await ed25519.verifyAsync(sigBytes, messageBytes, pubBytes);
  } catch {
    return false;
  }
}

export async function computeSha256Hex(data: ArrayBuffer | Uint8Array): Promise<string> {
  const buffer = data instanceof Uint8Array ? data : new Uint8Array(data);
  const digest = await crypto.subtle.digest('SHA-256', buffer as BufferSource);
  return bytesToHex(new Uint8Array(digest));
}

export async function verifyArtifactSha256(
  data: ArrayBuffer | Uint8Array,
  expectedSha256: string
): Promise<boolean> {
  if (!/^[0-9a-f]{64}$/i.test(expectedSha256)) return false;
  const actual = await computeSha256Hex(data);
  return actual.toLowerCase() === expectedSha256.toLowerCase();
}

export async function validateUpdateManifest(params: {
  manifest: UpdateManifest;
  currentVersion: string;
  currentDatabaseSchema: number;
  publicKeyHex: string;
}): Promise<ManifestValidationResult> {
  const { manifest, currentVersion, currentDatabaseSchema, publicKeyHex } = params;
  const errors: string[] = [];

  if (manifest.product !== PRODUCT_ID) {
    errors.push(`Identidad de producto inválida: "${manifest.product}".`);
  }
  if (!isValidSemVer(manifest.version)) {
    errors.push(`Versión SemVer inválida: "${manifest.version}".`);
  }
  if (manifest.tag !== `v${manifest.version}`) {
    errors.push(`Tag esperado "v${manifest.version}", recibido "${manifest.tag}".`);
  }
  if (!/^[0-9a-f]{7,40}$/i.test(manifest.commit)) {
    errors.push(`Commit SHA inválido: "${manifest.commit}".`);
  }
  if (!isValidSemVer(manifest.minSupportedVersion)) {
    errors.push(`minSupportedVersion inválida: "${manifest.minSupportedVersion}".`);
  } else if (compareSemVer(currentVersion, manifest.minSupportedVersion) < 0) {
    errors.push(
      `La versión actual (${currentVersion}) es inferior a la mínima soportada (${manifest.minSupportedVersion}).`
    );
  }
  if (
    typeof manifest.databaseSchema !== 'number' ||
    manifest.databaseSchema < currentDatabaseSchema
  ) {
    errors.push(
      `Esquema de base de datos incompatible (${manifest.databaseSchema} < ${currentDatabaseSchema}).`
    );
  }
  if (!manifest.assets?.app?.sha256 || !/^[0-9a-f]{64}$/i.test(manifest.assets.app.sha256)) {
    errors.push('Falta el hash SHA-256 válido del artefacto.');
  }

  const sigOk = await verifyEd25519ManifestSignature(manifest, publicKeyHex);
  if (!sigOk) {
    errors.push('Firma digital Ed25519 inválida o no verificable.');
  }

  return { valid: errors.length === 0, errors };
}
