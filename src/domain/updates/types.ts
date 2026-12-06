export const PRODUCT_ID = 'little-habits';

export interface UpdateAssetInfo {
  file: string;
  url?: string;
  sha256: string;
  size?: number;
}

export interface UpdateManifest {
  product: string;
  version: string;
  tag: string;
  commit: string;
  releasedAt: string;
  minSupportedVersion: string;
  databaseSchema: number;
  assets: {
    app: UpdateAssetInfo;
  };
  features: string[];
  releaseNotes?: string;
  signature: string; // hex-encoded Ed25519 signature over canonical payload
}

export interface UpdateCheckResult {
  status:
    | 'up-to-date'
    | 'update-available'
    | 'postponed'
    | 'invalid'
    | 'error';
  currentVersion: string;
  manifest?: UpdateManifest;
  reason?: string;
}
