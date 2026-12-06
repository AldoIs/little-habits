import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
import * as ed25519 from '@noble/ed25519';

const tag = process.env.RELEASE_TAG;
const commit = process.env.RELEASE_COMMIT;
const privateKeyHex = process.env.SIGNING_PRIVATE_KEY_HEX;
const artifactPath = process.env.ARTIFACT_PATH || 'little-habits-build.zip';

if (!tag || !commit || !privateKeyHex) {
  console.error('Missing RELEASE_TAG, RELEASE_COMMIT, or SIGNING_PRIVATE_KEY_HEX.');
  process.exit(1);
}

const version = tag.replace(/^v/, '');
const artifactBytes = readFileSync(artifactPath);
const sha256 = createHash('sha256').update(artifactBytes).digest('hex');

function canonicalize(obj) {
  if (Array.isArray(obj)) return obj.map(canonicalize);
  if (obj !== null && typeof obj === 'object') {
    const sorted = {};
    for (const key of Object.keys(obj).sort()) {
      if (key === 'signature') continue;
      if (obj[key] !== undefined) sorted[key] = canonicalize(obj[key]);
    }
    return sorted;
  }
  return obj;
}

const payload = {
  product: 'little-habits',
  version,
  tag,
  commit,
  releasedAt: new Date().toISOString(),
  minSupportedVersion: '1.0.0',
  databaseSchema: 2,
  assets: {
    app: {
      file: 'little-habits-build.zip',
      sha256,
    },
  },
  features: [`Release ${tag}`],
};

const canonicalBytes = new TextEncoder().encode(JSON.stringify(canonicalize(payload)));
const privBytes = Uint8Array.from(Buffer.from(privateKeyHex.trim(), 'hex'));
const signatureBytes = await ed25519.signAsync(canonicalBytes, privBytes);
const signature = Buffer.from(signatureBytes).toString('hex');

const manifest = { ...payload, signature };
writeFileSync('update-manifest.json', JSON.stringify(manifest, null, 2));
console.log(`Signed update-manifest.json for ${tag} (sha256=${sha256})`);
