# Project Roadmap

A phased delivery plan designed to deliver working vertical slices early while avoiding rework.

---

## Phase 0: Foundation & Strategic Alignment *(Completed)*

- [x] Initialize agentic repository (`AGENTS.md`, `README.md`, `docs/`, `docs/adr/`).
- [x] Draft Domain Model (`docs/DOMAIN_MODEL.md`) and Obsidian Vault Schema (`docs/VAULT_SCHEMA.md`).
- [x] Confirm all foundational strategic decisions with Project Owner:
  - Firebase Storage as primary canonical vault store behind `VaultStorageAdapter` (ADR-0006, superseding ADR-0002).
  - RBAC roles (`admin`, `editor`, `viewer`) from Phase 1 (ADR-0001).
  - Flat `objects/<id>.md` physical layout with `parent_id` + Obsidian wikilinks (ADR-0004).
  - React + TypeScript + Vite + Tailwind + `i18next` + TS Cloud Functions v2 (ADR-0005).
- [x] Mark confirmed ADRs as `Accepted`.

---

## Phase 1: Walking Skeleton (Auth + RBAC + Read-Only Vault Viewer) *(Next)*

- [ ] Scaffold monorepo workspaces (`web/`, `functions/`, `packages/domain/`).
- [ ] Configure Firebase Hosting (`baotrivn.web.app`), Firebase Auth (Google Sign-In), Firestore (user allowlist/RBAC), Firebase Storage security rules (deny direct client access to `vault/`), and Firebase Emulator Suite.
- [ ] Implement allowlist + RBAC middleware (`admin` / `editor` / `viewer`) in Cloud Functions, plus bootstrap admin seeding (`INITIAL_ADMIN_EMAILS`).
- [ ] Implement `VaultStorageAdapter` interface with two implementations:
  1. `LocalFilesystemAdapter` (for fast local dev & automated tests using a sample vault folder).
  2. `FirebaseStorageAdapter` (scoped strictly to the `vault/` prefix in Firebase Storage).
- [ ] Build the public **Welcome Page**, **Google Sign-In** flow, and **Admin User Management** panel with i18n scaffolding (`en` complete, `vi` structure ready).
- [ ] Build the authenticated **Asset Tree & Detail Viewer** reading live Markdown + CSV files from the vault.

---

## Phase 2: Asset & Maintenance CRUD

- [ ] Create new assets (minimal form: `name` + optional `parent`, auto-generated `id`) and edit optional metadata + Markdown notes (`editor` / `admin` only).
- [ ] Reparent assets safely with cycle detection.
- [ ] Add & view Maintenance Log entries (writing to `ledgers/maintenance-log.csv` and updating `last_maintenance`).
- [ ] Auto-regenerate `ledgers/assets-index.csv` on asset changes.
- [ ] Add optimistic concurrency protection (Storage object generation / `ETag`) and round-trip preservation tests (ensuring Obsidian frontmatter & notes are never clobbered).

---

## Phase 3: Invoices, Attachments & Obsidian ZIP Export

- [ ] Upload invoices, manuals, and photos directly into `vault/attachments/invoices/YYYY/` (or `manuals/` / `photos/`) and auto-link them in the asset Markdown note and CSV ledger.
- [ ] Authorized inline preview/download for PDFs and images in the web portal.
- [ ] One-click **Export Vault as ZIP** streaming the entire `vault/` prefix from Firebase Storage, verified to open cleanly in Obsidian with zero broken links.
- [ ] Optional rebuildable Firestore metadata cache if vault size makes cold reads slow.

---

## Phase 4: Vietnamese Localization & Smart Maintenance Helpers

- [ ] Complete Vietnamese (`vi`) UI translations and locale-aware date/currency formatting (`VND`, `EUR`, `USD`).
- [ ] Dashboard widgets: upcoming maintenance due dates, expiring warranties, and annual maintenance cost summary (from `maintenance-log.csv`).
- [ ] Optional scheduled maintenance reminder notifications (email / digest).
- [ ] *(Future, only if storage limits are reached)*: Add a `GoogleDriveAdapter` (or S3/R2 adapter) implementing `VaultStorageAdapter`.
