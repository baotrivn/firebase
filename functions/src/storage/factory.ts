import { getStorage } from "firebase-admin/storage";
import type { VaultStorageAdapter } from "./adapter.js";
import { FirebaseStorageAdapter } from "./firebase.js";
import { LocalFilesystemAdapter } from "./local.js";

let cachedAdapter: VaultStorageAdapter | null = null;

export function getVaultStorageAdapter(): VaultStorageAdapter {
  if (cachedAdapter) return cachedAdapter;

  const mode = (process.env.VAULT_STORAGE_ADAPTER || "firebase").toLowerCase();
  if (mode === "local") {
    const localPath = process.env.LOCAL_VAULT_PATH || "../.local-vault";
    cachedAdapter = new LocalFilesystemAdapter(localPath);
  } else {
    const bucket = getStorage().bucket();
    const prefix = process.env.FIREBASE_VAULT_PREFIX || "vault/";
    cachedAdapter = new FirebaseStorageAdapter(bucket, prefix);
  }

  return cachedAdapter;
}
