import * as ed25519 from '@noble/ed25519';

/**
 * Generates a fresh Ed25519 keypair for Little Habits release signing.
 * Store the PRIVATE key ONLY in GitHub Actions Secrets (LITTLE_HABITS_SIGNING_PRIVATE_KEY).
 * Put the PUBLIC key in src/infrastructure/updates/publicKey.ts or VITE_UPDATE_PUBLIC_KEY_HEX.
 */
const priv = ed25519.utils.randomPrivateKey();
const pub = await ed25519.getPublicKeyAsync(priv);

console.log('=== Little Habits Ed25519 Keypair ===');
console.log('PUBLIC  (safe for client / VITE_UPDATE_PUBLIC_KEY_HEX):');
console.log(Buffer.from(pub).toString('hex'));
console.log('\nPRIVATE (SECRET — store ONLY in GitHub Actions Secrets as LITTLE_HABITS_SIGNING_PRIVATE_KEY):');
console.log(Buffer.from(priv).toString('hex'));
