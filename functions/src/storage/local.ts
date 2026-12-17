import { createReadStream } from "node:fs";
import { mkdir, readdir, readFile, stat, unlink, writeFile } from "node:fs/promises";
import path from "node:path";
import type { Readable } from "node:stream";
import { normalizeVaultPath, type VaultFileInfo, type VaultStorageAdapter } from "./adapter.js";

export class LocalFilesystemAdapter implements VaultStorageAdapter {
  private readonly rootDir: string;

  constructor(rootDir: string) {
    this.rootDir = path.resolve(rootDir);
  }

  private resolveSafe(relativePath: string): string {
    const clean = normalizeVaultPath(relativePath);
    const fullPath = path.resolve(this.rootDir, clean);
    if (fullPath !== this.rootDir && !fullPath.startsWith(`${this.rootDir}${path.sep}`)) {
      throw new Error(`Path escapes vault root: "${relativePath}"`);
    }
    return fullPath;
  }

  async list(prefix = ""): Promise<VaultFileInfo[]> {
    const cleanPrefix = prefix ? normalizeVaultPath(prefix) : "";
    const results: VaultFileInfo[] = [];

    const walk = async (dir: string, relBase: string) => {
      let entries;
      try {
        entries = await readdir(dir, { withFileTypes: true });
      } catch (err) {
        if ((err as NodeJS.ErrnoException).code === "ENOENT") return;
        throw err;
      }

      for (const entry of entries) {
        const full = path.join(dir, entry.name);
        const rel = relBase ? `${relBase}/${entry.name}` : entry.name;
        if (entry.isDirectory()) {
          await walk(full, rel);
        } else if (entry.isFile()) {
          if (!cleanPrefix || rel.startsWith(cleanPrefix)) {
            const info = await stat(full);
            results.push({
              path: rel,
              size: info.size,
              updatedAt: info.mtime.toISOString(),
            });
          }
        }
      }
    };

    await walk(this.rootDir, "");
    return results.sort((a, b) => a.path.localeCompare(b.path));
  }

  async exists(relativePath: string): Promise<boolean> {
    try {
      await stat(this.resolveSafe(relativePath));
      return true;
    } catch {
      return false;
    }
  }

  async readText(relativePath: string): Promise<string> {
    return readFile(this.resolveSafe(relativePath), "utf8");
  }

  async writeText(relativePath: string, content: string): Promise<void> {
    const target = this.resolveSafe(relativePath);
    await mkdir(path.dirname(target), { recursive: true });
    await writeFile(target, content, "utf8");
  }

  async readStream(relativePath: string): Promise<Readable> {
    return createReadStream(this.resolveSafe(relativePath));
  }

  async writeBinary(relativePath: string, data: Buffer): Promise<void> {
    const target = this.resolveSafe(relativePath);
    await mkdir(path.dirname(target), { recursive: true });
    await writeFile(target, data);
  }

  async delete(relativePath: string): Promise<void> {
    await unlink(this.resolveSafe(relativePath));
  }
}
