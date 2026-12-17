import {
  buildAssetTree,
  generateId,
  serializeAssetMarkdown,
  serializeAssetsIndexCsv,
  serializeMaintenanceLogCsv,
  type AllowlistUser,
  type AssetAttachmentLink,
  type AssetRecord,
  type AssetTreeNode,
  type CreateAssetInput,
  type MaintenanceLogEntry,
  type UserRole,
} from "@baotrivn/domain";
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  orderBy,
  query,
  setDoc,
  where,
} from "firebase/firestore";
import JSZip from "jszip";
import { auth, db } from "./firebase";

export interface PortalUserProfile {
  uid: string;
  email: string;
  displayName?: string;
  photoURL?: string;
  role: UserRole;
}

export class ApiError extends Error {
  constructor(
    message: string,
    public readonly status: number,
    public readonly code?: string
  ) {
    super(message);
  }
}

function requireSignedInEmail(): { uid: string; email: string; displayName?: string; photoURL?: string } {
  const user = auth.currentUser;
  if (!user || !user.email) {
    throw new ApiError("Not signed in", 401);
  }
  return {
    uid: user.uid,
    email: user.email.toLowerCase(),
    displayName: user.displayName || undefined,
    photoURL: user.photoURL || undefined,
  };
}

function stripUndefined<T extends Record<string, unknown>>(obj: T): Record<string, unknown> {
  const clean: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(obj)) {
    if (v !== undefined) clean[k] = v;
  }
  return clean;
}

export const api = {
  async getMe(): Promise<{ user: PortalUserProfile }> {
    const current = requireSignedInEmail();
    const snap = await getDoc(doc(db, "allowlist_users", current.email));
    if (!snap.exists()) {
      throw new ApiError("Account is not on the BaoTriVN allowlist.", 403, "NOT_ALLOWLISTED");
    }
    const data = snap.data() as Partial<AllowlistUser>;
    if (data.role !== "admin" && data.role !== "editor" && data.role !== "viewer") {
      throw new ApiError("Invalid user role configuration.", 403, "INVALID_ROLE");
    }
    return {
      user: {
        ...current,
        role: data.role,
      },
    };
  },

  async listAssets(): Promise<{ assets: AssetRecord[]; tree: AssetTreeNode[] }> {
    const snapshot = await getDocs(collection(db, "assets"));
    const assets = snapshot.docs
      .map((d) => d.data() as AssetRecord)
      .sort((a, b) => a.frontmatter.name.localeCompare(b.frontmatter.name));
    return { assets, tree: buildAssetTree(assets) };
  },

  async getAsset(id: string): Promise<{ asset: AssetRecord; maintenance: MaintenanceLogEntry[] }> {
    const snap = await getDoc(doc(db, "assets", id));
    if (!snap.exists()) {
      throw new ApiError("Asset not found.", 404);
    }
    const q = query(collection(db, "maintenance_logs"), where("asset_id", "==", id));
    const logSnap = await getDocs(q);
    const maintenance = logSnap.docs
      .map((d) => d.data() as MaintenanceLogEntry)
      .sort((a, b) => b.date.localeCompare(a.date));

    return {
      asset: snap.data() as AssetRecord,
      maintenance,
    };
  },

  async createAsset(input: CreateAssetInput): Promise<{ asset: AssetRecord }> {
    const current = requireSignedInEmail();
    const name = input.name?.trim();
    if (!name) throw new ApiError("Asset name is required.", 400);

    const id = generateId("obj");
    const now = new Date().toISOString();
    const parentId = input.parent_id ? input.parent_id.trim() : null;

    const frontmatter = stripUndefined({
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
      attachments: input.attachments || [],
      tags: input.tags && input.tags.length > 0 ? input.tags : ["asset"],
      created_at: now,
      updated_at: now,
      updated_by: current.email,
    }) as AssetRecord["frontmatter"];

    const asset: AssetRecord = {
      vaultPath: `objects/${id}.md`,
      frontmatter,
      body: input.body?.trim() || `# ${name}\n\n## Notes\n`,
    };

    await setDoc(doc(db, "assets", id), asset);
    return { asset };
  },

  async addAttachmentLink(assetId: string, link: AssetAttachmentLink): Promise<{ asset: AssetRecord }> {
    const current = requireSignedInEmail();
    const ref = doc(db, "assets", assetId);
    const snap = await getDoc(ref);
    if (!snap.exists()) throw new ApiError("Asset not found.", 404);

    const asset = snap.data() as AssetRecord;
    const existing = Array.isArray(asset.frontmatter.attachments)
      ? asset.frontmatter.attachments
      : [];

    const cleanedLink = stripUndefined({
      title: link.title.trim(),
      url: link.url.trim(),
      type: link.type,
      date: link.date?.trim() || undefined,
    }) as unknown as AssetAttachmentLink;

    const updated: AssetRecord = {
      ...asset,
      frontmatter: {
        ...asset.frontmatter,
        attachments: [...existing, cleanedLink],
        updated_at: new Date().toISOString(),
        updated_by: current.email,
      },
    };

    await setDoc(ref, updated);
    return { asset: updated };
  },

  async seedVault(): Promise<{ seeded: boolean }> {
    const existing = await this.listAssets();
    if (existing.assets.length > 0) return { seeded: false };

    const apt = await this.createAsset({
      name: "Vacation Apartment",
      category: "property",
      status: "active",
      location_note: "Coastal residence",
      tags: ["asset", "property"],
      body: "# Vacation Apartment\n\nPrimary vacation property.\n",
    });

    const livingRoom = await this.createAsset({
      name: "Living Room",
      parent_id: apt.asset.frontmatter.id,
      category: "room",
      status: "active",
      tags: ["asset", "room"],
      body: "# Living Room\n\nMain living area inside Vacation Apartment.\n",
    });

    const ac = await this.createAsset({
      name: "Split AC Unit",
      parent_id: livingRoom.asset.frontmatter.id,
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
    });

    await this.createAsset({
      name: "Homeserver",
      category: "it_hardware",
      status: "active",
      manufacturer: "Custom Build",
      purchase_date: "2025-01-20",
      purchase_price: 850,
      currency: "EUR",
      tags: ["asset", "it", "homelab"],
      body: "# Homeserver\n\nRuns Proxmox VE with mirrored NVMe boot drives.\n",
    });

    const entryId = generateId("mnt");
    const sampleEntry: MaintenanceLogEntry = {
      entry_id: entryId,
      asset_id: ac.asset.frontmatter.id,
      date: "2026-09-01",
      type: "cleaning",
      summary: "Cleaned indoor filters and inspected refrigerant pressure",
      cost: 450000,
      currency: "VND",
      performed_by: "Local HVAC Service",
      notes: "Next cleaning recommended in 6 months",
    };

    await setDoc(doc(db, "maintenance_logs", entryId), sampleEntry);
    return { seeded: true };
  },

  async listAdminUsers(): Promise<{ users: AllowlistUser[] }> {
    const q = query(collection(db, "allowlist_users"), orderBy("email"));
    const snapshot = await getDocs(q);
    return { users: snapshot.docs.map((d) => d.data() as AllowlistUser) };
  },

  async upsertAdminUser(email: string, role: UserRole): Promise<{ user: AllowlistUser }> {
    const current = requireSignedInEmail();
    const normalized = email.trim().toLowerCase();
    if (!normalized || !normalized.includes("@")) {
      throw new ApiError("Invalid email address.", 400);
    }

    const record: AllowlistUser = {
      email: normalized,
      role,
      addedAt: new Date().toISOString(),
      addedBy: current.email,
    };

    await setDoc(doc(db, "allowlist_users", normalized), record, { merge: true });
    return { user: record };
  },

  async removeAdminUser(email: string): Promise<{ removed: string }> {
    const current = requireSignedInEmail();
    const normalized = email.trim().toLowerCase();
    if (normalized === current.email) {
      throw new ApiError("Admins cannot remove themselves from the allowlist.", 400);
    }
    await deleteDoc(doc(db, "allowlist_users", normalized));
    return { removed: normalized };
  },

  /**
   * Generates a 100% vendor-agnostic Obsidian vault ZIP directly in the browser (ADR-0007).
   */
  async downloadVaultZip(): Promise<void> {
    const { assets } = await this.listAssets();
    const logSnap = await getDocs(collection(db, "maintenance_logs"));
    const logs = logSnap.docs
      .map((d) => d.data() as MaintenanceLogEntry)
      .sort((a, b) => b.date.localeCompare(a.date));

    const zip = new JSZip();
    const root = zip.folder("BaoTriVN-Vault");
    if (!root) throw new Error("Failed to initialize ZIP archive.");

    root.file(
      "README.md",
      `# BaoTriVN Maintenance Vault\n\nExported from [baotrivn.web.app](https://baotrivn.web.app) on ${new Date().toISOString()}.\n\n- Assets: \`objects/\`\n- Ledgers: \`ledgers/assets-index.csv\`, \`ledgers/maintenance-log.csv\`\n`
    );

    root.file(
      ".obsidian/app.json",
      JSON.stringify({ useMarkdownLinks: true }, null, 2) + "\n"
    );

    for (const asset of assets) {
      const attachments = asset.frontmatter.attachments || [];
      let body = asset.body;
      if (attachments.length > 0 && !body.includes("## Documents & Invoices")) {
        const linksMd = attachments
          .map((a) => `- [${a.date ? `${a.date} ` : ""}${a.title}](${a.url}) *(${a.type})*`)
          .join("\n");
        body = `${body.trimEnd()}\n\n## Documents & Invoices\n\n${linksMd}\n`;
      }
      const md = serializeAssetMarkdown({ ...asset, body });
      root.file(asset.vaultPath, md);
    }

    root.file("ledgers/assets-index.csv", serializeAssetsIndexCsv(assets));
    root.file("ledgers/maintenance-log.csv", serializeMaintenanceLogCsv(logs));

    const blob = await zip.generateAsync({ type: "blob" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `baotrivn-vault-${new Date().toISOString().slice(0, 10)}.zip`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  },
};
