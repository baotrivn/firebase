import {
  generateId,
  isValidAssetId,
  parseAssetMarkdown,
  parseMaintenanceLogCsv,
  serializeAssetMarkdown,
  serializeAssetsIndexCsv,
  serializeMaintenanceLogCsv,
  wouldCreateCycle,
  type AssetRecord,
  type CreateAssetInput,
  type MaintenanceLogEntry,
  type UpdateAssetInput,
} from "@baotrivn/domain";
import type { VaultStorageAdapter } from "../storage/adapter.js";

const OBJECTS_PREFIX = "objects/";
const MAINTENANCE_LOG_PATH = "ledgers/maintenance-log.csv";
const ASSETS_INDEX_PATH = "ledgers/assets-index.csv";

export class VaultService {
  constructor(private readonly storage: VaultStorageAdapter) {}

  async listAssets(): Promise<AssetRecord[]> {
    const files = await this.storage.list(OBJECTS_PREFIX);
    const mdFiles = files.filter((f) => f.path.endsWith(".md"));

    const records = await Promise.all(
      mdFiles.map(async (file) => {
        const content = await this.storage.readText(file.path);
        return parseAssetMarkdown(content, file.path);
      })
    );

    return records.sort((a, b) => a.frontmatter.name.localeCompare(b.frontmatter.name));
  }

  async getAsset(id: string): Promise<AssetRecord | null> {
    if (!isValidAssetId(id)) return null;
    const vaultPath = `${OBJECTS_PREFIX}${id}.md`;
    if (!(await this.storage.exists(vaultPath))) return null;
    const content = await this.storage.readText(vaultPath);
    return parseAssetMarkdown(content, vaultPath);
  }

  async createAsset(input: CreateAssetInput, actorEmail: string): Promise<AssetRecord> {
    const name = input.name?.trim();
    if (!name) {
      throw new Error("Asset name is required.");
    }

    const parentId = input.parent_id ? input.parent_id.trim() : null;
    if (parentId) {
      const parent = await this.getAsset(parentId);
      if (!parent) {
        throw new Error(`Parent asset "${parentId}" does not exist.`);
      }
    }

    const id = generateId("obj");
    const now = new Date().toISOString();
    const vaultPath = `${OBJECTS_PREFIX}${id}.md`;

    const record: AssetRecord = {
      vaultPath,
      frontmatter: {
        schema_version: 1,
        id,
        name,
        aliases: [name],
        parent_id: parentId,
        parent: parentId ? `[[${parentId}]]` : null,
        category: input.category || "general",
        status: input.status || "active",
        purchase_date: input.purchase_date,
        purchase_price: input.purchase_price,
        currency: input.currency,
        vendor: input.vendor,
        manufacturer: input.manufacturer,
        model: input.model,
        serial_number: input.serial_number,
        warranty_until: input.warranty_until,
        last_maintenance: input.last_maintenance,
        next_maintenance: input.next_maintenance,
        maintenance_interval_days: input.maintenance_interval_days,
        location_note: input.location_note,
        tags: input.tags && input.tags.length > 0 ? input.tags : ["asset"],
        created_at: now,
        updated_at: now,
        updated_by: actorEmail,
      },
      body: input.body?.trim() || `# ${name}\n\n## Notes\n`,
    };

    await this.storage.writeText(vaultPath, serializeAssetMarkdown(record));
    await this.rebuildAssetsIndex();
    return record;
  }

  async updateAsset(id: string, input: UpdateAssetInput, actorEmail: string): Promise<AssetRecord> {
    const existing = await this.getAsset(id);
    if (!existing) {
      throw new Error(`Asset "${id}" not found.`);
    }

    if (input.parent_id !== undefined) {
      const nextParent = input.parent_id ? input.parent_id.trim() : null;
      if (nextParent) {
        const allAssets = await this.listAssets();
        if (!allAssets.some((a) => a.frontmatter.id === nextParent)) {
          throw new Error(`Parent asset "${nextParent}" does not exist.`);
        }
        if (wouldCreateCycle(allAssets, id, nextParent)) {
          throw new Error("Cannot set parent_id: this change would create a hierarchy cycle.");
        }
      }
      existing.frontmatter.parent_id = nextParent;
    }

    if (input.name !== undefined) {
      const trimmed = input.name.trim();
      if (!trimmed) throw new Error("Asset name cannot be empty.");
      existing.frontmatter.name = trimmed;
    }

    const optionalFields: Array<keyof UpdateAssetInput> = [
      "category",
      "status",
      "purchase_date",
      "purchase_price",
      "currency",
      "vendor",
      "manufacturer",
      "model",
      "serial_number",
      "warranty_until",
      "last_maintenance",
      "next_maintenance",
      "maintenance_interval_days",
      "location_note",
      "tags",
    ];

    for (const field of optionalFields) {
      if (input[field] !== undefined) {
        (existing.frontmatter as Record<string, unknown>)[field] = input[field];
      }
    }

    if (input.body !== undefined) {
      existing.body = input.body;
    }

    existing.frontmatter.updated_at = new Date().toISOString();
    existing.frontmatter.updated_by = actorEmail;

    await this.storage.writeText(existing.vaultPath, serializeAssetMarkdown(existing));
    await this.rebuildAssetsIndex();
    return existing;
  }

  async listMaintenanceLog(assetId?: string): Promise<MaintenanceLogEntry[]> {
    if (!(await this.storage.exists(MAINTENANCE_LOG_PATH))) {
      return [];
    }
    const csv = await this.storage.readText(MAINTENANCE_LOG_PATH);
    const entries = parseMaintenanceLogCsv(csv);
    const filtered = assetId ? entries.filter((e) => e.asset_id === assetId) : entries;
    return filtered.sort((a, b) => b.date.localeCompare(a.date));
  }

  async rebuildAssetsIndex(): Promise<void> {
    const assets = await this.listAssets();
    const csv = serializeAssetsIndexCsv(assets);
    await this.storage.writeText(ASSETS_INDEX_PATH, csv);
  }

  /**
   * Initializes an empty vault with a minimal Obsidian config and example hierarchy.
   */
  async seedIfEmpty(actorEmail: string): Promise<{ seeded: boolean }> {
    const existing = await this.storage.list(OBJECTS_PREFIX);
    if (existing.some((f) => f.path.endsWith(".md"))) {
      return { seeded: false };
    }

    await this.storage.writeText(
      "README.md",
      `# BaoTriVN Maintenance Vault\n\nVendor-agnostic Obsidian vault managed by [baotrivn.web.app](https://baotrivn.web.app).\n\n- Assets live in \`objects/\`\n- Tabular logs live in \`ledgers/\`\n- Invoices & manuals live in \`attachments/\`\n`
    );

    await this.storage.writeText(
      ".obsidian/app.json",
      JSON.stringify({ attachmentFolderPath: "attachments", useMarkdownLinks: true }, null, 2) + "\n"
    );

    const apt = await this.createAsset(
      {
        name: "Vacation Apartment",
        category: "property",
        status: "active",
        location_note: "Coastal residence",
        tags: ["asset", "property"],
        body: "# Vacation Apartment\n\nPrimary vacation property.\n",
      },
      actorEmail
    );

    const livingRoom = await this.createAsset(
      {
        name: "Living Room",
        parent_id: apt.frontmatter.id,
        category: "room",
        status: "active",
        tags: ["asset", "room"],
        body: "# Living Room\n\nMain living area inside Vacation Apartment.\n",
      },
      actorEmail
    );

    const ac = await this.createAsset(
      {
        name: "Split AC Unit",
        parent_id: livingRoom.frontmatter.id,
        category: "appliance",
        status: "active",
        manufacturer: "Daikin",
        model: "FTKC35UAVMV",
        purchase_date: "2024-06-15",
        purchase_price: 11500000,
        currency: "VND",
        last_maintenance: "2026-09-01",
        next_maintenance: "2027-03-01",
        maintenance_interval_days: 180,
        tags: ["asset", "appliance", "hvac"],
        body: "# Split AC Unit\n\nInstalled on the north wall.\n",
      },
      actorEmail
    );

    await this.createAsset(
      {
        name: "Homeserver",
        category: "it_hardware",
        status: "active",
        manufacturer: "Custom Build",
        purchase_date: "2025-01-20",
        purchase_price: 850,
        currency: "EUR",
        tags: ["asset", "it", "homelab"],
        body: "# Homeserver\n\nRuns Proxmox VE with mirrored NVMe boot drives.\n",
      },
      actorEmail
    );

    const sampleLog: MaintenanceLogEntry[] = [
      {
        entry_id: generateId("mnt"),
        asset_id: ac.frontmatter.id,
        date: "2026-09-01",
        type: "cleaning",
        summary: "Cleaned indoor filters and inspected refrigerant pressure",
        cost: 450000,
        currency: "VND",
        performed_by: "Local HVAC Service",
        notes: "Next cleaning recommended in 6 months",
      },
    ];

    await this.storage.writeText(MAINTENANCE_LOG_PATH, serializeMaintenanceLogCsv(sampleLog));
    return { seeded: true };
  }
}
