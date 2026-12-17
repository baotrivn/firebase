import type { Readable } from "node:stream";

export interface VaultFileInfo {
  /** Vault-relative POSIX path, e.g. "objects/obj-01apt.md" */
  path: string;
  size?: number;
  updatedAt?: string;
}

/**
 * Pluggable storage boundary for the canonical Obsidian vault (ADR-0006).
 * Implementations MUST enforce strict root scoping and reject path traversal.
 */
export interface VaultStorageAdapter {
  list(prefix?: string): Promise<VaultFileInfo[]>;
  exists(relativePath: string): Promise<boolean>;
  readText(relativePath: string): Promise<string>;
  writeText(relativePath: string, content: string): Promise<void>;
  readStream(relativePath: string): Promise<Readable>;
  writeBinary(relativePath: string, data: Buffer, contentType?: string): Promise<void>;
  delete(relativePath: string): Promise<void>;
}

/**
 * Normalizes and validates a vault-relative path, preventing directory traversal.
 */
export function normalizeVaultPath(relativePath: string): string {
  const normalized = relativePath
    .replace(/\\/g, "/")
    .replace(/^\/+/, "")
    .replace(/\/+/g, "/");

  const segments = normalized.split("/");
  if (segments.some((s) => s === ".." || s === ".")) {
    throw new Error(`Invalid vault path (path traversal rejected): "${relativePath}"`);
  }
  return normalized;
}
