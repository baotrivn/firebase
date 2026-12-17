export type UserRole = "admin" | "editor" | "viewer";

export interface AllowlistUser {
  email: string;
  role: UserRole;
  displayName?: string;
  addedAt: string;
  addedBy?: string;
}

export type AssetStatus =
  | "active"
  | "needs_maintenance"
  | "in_repair"
  | "retired"
  | "sold";

export interface AssetAttachmentLink {
  title: string;
  url: string;
  type: "invoice" | "manual" | "photo" | "other";
  date?: string;
}

export interface AssetFrontmatter {
  schema_version: number;
  id: string;
  name: string;
  aliases?: string[];
  parent_id: string | null;
  parent?: string | null;
  category?: string;
  status?: AssetStatus;
  purchase_date?: string;
  purchase_price?: number;
  currency?: string;
  vendor?: string;
  manufacturer?: string;
  model?: string;
  serial_number?: string;
  warranty_until?: string;
  last_maintenance?: string;
  next_maintenance?: string;
  maintenance_interval_days?: number;
  location_note?: string;
  attachments?: AssetAttachmentLink[];
  tags?: string[];
  created_at?: string;
  updated_at?: string;
  updated_by?: string;
  /** Preserves any custom/Obsidian properties not explicitly modeled */
  [key: string]: unknown;
}

export interface AssetRecord {
  frontmatter: AssetFrontmatter;
  /** Markdown content below the YAML frontmatter, preserved intact on edits */
  body: string;
  /** Relative path inside the vault, e.g. "objects/obj-01apt.md" */
  vaultPath: string;
}

export interface AssetTreeNode {
  asset: AssetRecord;
  children: AssetTreeNode[];
}

export type MaintenanceType =
  | "inspection"
  | "cleaning"
  | "repair"
  | "replacement"
  | "upgrade"
  | string;

export interface MaintenanceLogEntry {
  entry_id: string;
  asset_id: string;
  date: string;
  type: MaintenanceType;
  summary: string;
  cost?: number;
  currency?: string;
  performed_by?: string;
  invoice_path?: string;
  notes?: string;
}

export interface CreateAssetInput {
  name: string;
  parent_id?: string | null;
  category?: string;
  status?: AssetStatus;
  purchase_date?: string;
  purchase_price?: number;
  currency?: string;
  vendor?: string;
  manufacturer?: string;
  model?: string;
  serial_number?: string;
  warranty_until?: string;
  last_maintenance?: string;
  next_maintenance?: string;
  maintenance_interval_days?: number;
  location_note?: string;
  attachments?: AssetAttachmentLink[];
  tags?: string[];
  body?: string;
}

export interface UpdateAssetInput extends Partial<CreateAssetInput> {}
