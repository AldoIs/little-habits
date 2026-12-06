/**
 * Embedded Ed25519 public verification key (hex, 32 bytes).
 * The corresponding private key MUST be stored exclusively in GitHub Actions Secrets
 * (LITTLE_HABITS_SIGNING_PRIVATE_KEY) and NEVER committed to the repository or client bundle.
 */
export const UPDATE_PUBLIC_KEY_HEX =
  import.meta.env.VITE_UPDATE_PUBLIC_KEY_HEX ||
  'f15084907fc8feb1cb5d6cd1caf9b143eb93e2487530647fbcc81719f11fbc99';

/**
 * Unauthenticated public URL for the signed update manifest hosted on GitHub Pages.
 */
export const DEFAULT_UPDATE_MANIFEST_URL =
  import.meta.env.VITE_UPDATE_MANIFEST_URL || './update-manifest.json';
