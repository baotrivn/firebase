import archiver from "archiver";
import cors from "cors";
import express, { type Response } from "express";
import { buildAssetTree, type UserRole } from "@baotrivn/domain";
import {
  authenticate,
  listAllowlistUsers,
  removeAllowlistUser,
  requireRole,
  upsertAllowlistUser,
  type AuthenticatedRequest,
} from "./auth/rbac.js";
import { getVaultStorageAdapter } from "./storage/factory.js";
import { VaultService } from "./vault/service.js";

export function createApp() {
  const app = express();
  app.use(cors({ origin: true }));
  app.use(express.json({ limit: "2mb" }));

  const router = express.Router();

  router.get("/health", (_req, res) => {
    res.json({ ok: true, service: "baotrivn-api" });
  });

  // All routes below require authenticated allowlisted user
  router.use(authenticate);

  router.get("/me", (req: AuthenticatedRequest, res: Response) => {
    res.json({ user: req.user });
  });

  // Assets (Read: viewer+)
  router.get("/assets", requireRole("viewer"), async (_req: AuthenticatedRequest, res: Response) => {
    try {
      const service = new VaultService(getVaultStorageAdapter());
      const assets = await service.listAssets();
      const tree = buildAssetTree(assets);
      res.json({ assets, tree });
    } catch (err) {
      console.error("GET /assets error:", err);
      res.status(500).json({ error: "Failed to load assets from vault." });
    }
  });

  router.get("/assets/:id", requireRole("viewer"), async (req: AuthenticatedRequest, res: Response) => {
    try {
      const service = new VaultService(getVaultStorageAdapter());
      const asset = await service.getAsset(req.params.id);
      if (!asset) {
        res.status(404).json({ error: "Asset not found." });
        return;
      }
      const maintenance = await service.listMaintenanceLog(asset.frontmatter.id);
      res.json({ asset, maintenance });
    } catch (err) {
      console.error("GET /assets/:id error:", err);
      res.status(500).json({ error: "Failed to load asset." });
    }
  });

  // Assets (Write: editor+)
  router.post("/assets", requireRole("editor"), async (req: AuthenticatedRequest, res: Response) => {
    try {
      const service = new VaultService(getVaultStorageAdapter());
      const asset = await service.createAsset(req.body, req.user!.email);
      res.status(201).json({ asset });
    } catch (err) {
      const message = err instanceof Error ? err.message : "Failed to create asset.";
      res.status(400).json({ error: message });
    }
  });

  router.patch("/assets/:id", requireRole("editor"), async (req: AuthenticatedRequest, res: Response) => {
    try {
      const service = new VaultService(getVaultStorageAdapter());
      const asset = await service.updateAsset(req.params.id, req.body, req.user!.email);
      res.json({ asset });
    } catch (err) {
      const message = err instanceof Error ? err.message : "Failed to update asset.";
      const status = message.includes("not found") ? 404 : 400;
      res.status(status).json({ error: message });
    }
  });

  // Maintenance log (Read: viewer+)
  router.get("/maintenance", requireRole("viewer"), async (req: AuthenticatedRequest, res: Response) => {
    try {
      const service = new VaultService(getVaultStorageAdapter());
      const assetId = typeof req.query.assetId === "string" ? req.query.assetId : undefined;
      const entries = await service.listMaintenanceLog(assetId);
      res.json({ entries });
    } catch (err) {
      console.error("GET /maintenance error:", err);
      res.status(500).json({ error: "Failed to load maintenance log." });
    }
  });

  // Vault initialization (editor+)
  router.post("/vault/seed", requireRole("editor"), async (req: AuthenticatedRequest, res: Response) => {
    try {
      const service = new VaultService(getVaultStorageAdapter());
      const result = await service.seedIfEmpty(req.user!.email);
      res.json(result);
    } catch (err) {
      console.error("POST /vault/seed error:", err);
      res.status(500).json({ error: "Failed to initialize sample vault." });
    }
  });

  // One-click Obsidian Vault ZIP Export (viewer+)
  router.get("/vault/export.zip", requireRole("viewer"), async (_req: AuthenticatedRequest, res: Response) => {
    try {
      const storage = getVaultStorageAdapter();
      const files = await storage.list();

      res.setHeader("Content-Type", "application/zip");
      res.setHeader(
        "Content-Disposition",
        `attachment; filename="baotrivn-vault-${new Date().toISOString().slice(0, 10)}.zip"`
      );

      const archive = archiver("zip", { zlib: { level: 6 } });
      archive.on("error", (err) => {
        console.error("ZIP archive error:", err);
        if (!res.headersSent) {
          res.status(500).json({ error: "Failed to export vault ZIP." });
        }
      });

      archive.pipe(res);
      for (const file of files) {
        const stream = await storage.readStream(file.path);
        archive.append(stream, { name: `BaoTriVN-Vault/${file.path}` });
      }
      await archive.finalize();
    } catch (err) {
      console.error("GET /vault/export.zip error:", err);
      if (!res.headersSent) {
        res.status(500).json({ error: "Failed to export vault ZIP." });
      }
    }
  });

  // Admin: User Allowlist & RBAC Management (admin only)
  router.get("/admin/users", requireRole("admin"), async (_req: AuthenticatedRequest, res: Response) => {
    try {
      const users = await listAllowlistUsers();
      res.json({ users });
    } catch (err) {
      console.error("GET /admin/users error:", err);
      res.status(500).json({ error: "Failed to load allowlist users." });
    }
  });

  router.put("/admin/users", requireRole("admin"), async (req: AuthenticatedRequest, res: Response) => {
    try {
      const { email, role, displayName } = req.body as {
        email?: string;
        role?: UserRole;
        displayName?: string;
      };
      if (!email || !role || !["admin", "editor", "viewer"].includes(role)) {
        res.status(400).json({ error: 'Valid "email" and "role" (admin|editor|viewer) are required.' });
        return;
      }
      const user = await upsertAllowlistUser(email, role, req.user!.email, displayName);
      res.json({ user });
    } catch (err) {
      const message = err instanceof Error ? err.message : "Failed to save user.";
      res.status(400).json({ error: message });
    }
  });

  router.delete(
    "/admin/users/:email",
    requireRole("admin"),
    async (req: AuthenticatedRequest, res: Response) => {
      try {
        const targetEmail = decodeURIComponent(req.params.email).toLowerCase();
        if (targetEmail === req.user!.email.toLowerCase()) {
          res.status(400).json({ error: "Admins cannot remove themselves from the allowlist." });
          return;
        }
        await removeAllowlistUser(targetEmail);
        res.json({ removed: targetEmail });
      } catch (err) {
        console.error("DELETE /admin/users/:email error:", err);
        res.status(500).json({ error: "Failed to remove user." });
      }
    }
  );

  // Mount at both /api and / so Firebase Hosting rewrites and direct function URLs both work
  app.use("/api", router);
  app.use("/", router);

  return app;
}
