import type { Bucket } from "@google-cloud/storage";
import type { Readable } from "node:stream";
import { normalizeVaultPath, type VaultFileInfo, type VaultStorageAdapter } from "./adapter.js";

export class FirebaseStorageAdapter implements VaultStorageAdapter {
  private readonly bucket: Bucket;
  private readonly prefix: string;

  constructor(bucket: Bucket, prefix = "vault/") {
    this.bucket = bucket;
    const cleaned = prefix.replace(/^\/+/, "").replace(/\/+$/, "");
    this.prefix = cleaned ? `${cleaned}/` : "";
  }

  private toObjectName(relativePath: string): string {
    const clean = normalizeVaultPath(relativePath);
    return `${this.prefix}${clean}`;
  }

  async list(subPrefix = ""): Promise<VaultFileInfo[]> {
    const cleanSub = subPrefix ? normalizeVaultPath(subPrefix) : "";
    const [files] = await this.bucket.getFiles({
      prefix: `${this.prefix}${cleanSub}`,
    });

    return files
      .filter((f) => !f.name.endsWith("/"))
      .map((f) => ({
        path: f.name.slice(this.prefix.length),
        size: f.metadata.size ? Number(f.metadata.size) : undefined,
        updatedAt: typeof f.metadata.updated === "string" ? f.metadata.updated : undefined,
      }))
      .sort((a, b) => a.path.localeCompare(b.path));
  }

  async exists(relativePath: string): Promise<boolean> {
    const [exists] = await this.bucket.file(this.toObjectName(relativePath)).exists();
    return exists;
  }

  async readText(relativePath: string): Promise<string> {
    const [buf] = await this.bucket.file(this.toObjectName(relativePath)).download();
    return buf.toString("utf8");
  }

  async writeText(relativePath: string, content: string): Promise<void> {
    const file = this.bucket.file(this.toObjectName(relativePath));
    const contentType = relativePath.endsWith(".csv")
      ? "text/csv; charset=utf-8"
      : relativePath.endsWith(".json")
      ? "application/json; charset=utf-8"
      : "text/markdown; charset=utf-8";

    await file.save(content, {
      contentType,
      resumable: false,
    });
  }

  async readStream(relativePath: string): Promise<Readable> {
    return this.bucket.file(this.toObjectName(relativePath)).createReadStream();
  }

  async writeBinary(
    relativePath: string,
    data: Buffer,
    contentType = "application/octet-stream"
  ): Promise<void> {
    const file = this.bucket.file(this.toObjectName(relativePath));
    await file.save(data, {
      contentType,
      resumable: false,
    });
  }

  async delete(relativePath: string): Promise<void> {
    await this.bucket.file(this.toObjectName(relativePath)).delete({ ignoreNotFound: true });
  }
}
