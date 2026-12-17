# AGENTS.md — Agentic Guide for `baotrivn.web.app`

This repository contains the architecture, documentation, and source code for **BaoTriVN** (`baotrivn.web.app`), a multilingual maintenance and asset management portal hosted on Firebase, backed by a vendor-agnostic **Obsidian-compatible vault stored in Firebase Storage** (behind a pluggable storage adapter so future migration to Google Drive or another backend stays trivial).

---

## 1. Non-Negotiable Architectural Invariants

Every agent and contributor working in this repository MUST respect these invariants unless explicitly superseded by a new `Accepted` ADR:

1. **Vendor-Agnostic Obsidian Vault as Source of Truth**:
   - Canonical asset records, maintenance logs, and invoices MUST live in plain, human-readable files (Markdown with YAML frontmatter, CSV ledgers, standard PDF/image attachments) under the `vault/` prefix in Firebase Storage (see [ADR-0003](docs/adr/0003-obsidian-vault-as-source-of-truth.md) and [ADR-0006](docs/adr/0006-firebase-storage-vs-google-drive-role.md)).
   - Exporting the vault as a ZIP and opening it in Obsidian on any computer MUST work with zero proprietary conversion steps.
2. **Pluggable Storage & Backend-Only Vault Access**:
   - All vault file reads/writes MUST go through the `VaultStorageAdapter` interface inside trusted backend code (Firebase Cloud Functions v2), never directly from the browser to Firebase Storage.
   - Never commit `*service-account*.json`, `firebase-adminsdk*.json`, or `.env` files.
3. **Allowlist + RBAC from Day One**:
   - Firebase Authentication restricts portal access to an explicit allowlist of Google accounts with three roles: `admin`, `editor`, and `viewer` (see [ADR-0001](docs/adr/0001-firebase-hosting-and-auth-allowlist.md)).
   - Every mutating backend endpoint MUST verify the caller's role (`editor` or `admin`; user management requires `admin`).
4. **Immutable Internal IDs & Flat Physical Objects**:
   - Every asset (object) has a mandatory immutable `id` and a human-readable `name`, stored in `objects/<id>.md` with logical hierarchy via `parent_id` (see [ADR-0004](docs/adr/0004-hierarchical-asset-data-model.md)).
   - Renaming or reparenting an asset MUST NOT break child references or invoice links.
5. **Language Policy**:
   - **Code, file names, folder names, internal IDs, YAML keys, CSV headers, ADRs, and technical docs**: English only.
   - **User Interface (i18n)**: English (`en`) primary, designed from day one with `i18next` for Vietnamese (`vi`) and future locales (see [ADR-0005](docs/adr/0005-frontend-stack-and-i18n.md)).
   - **Human-to-agent discussion**: English or German (matching the user's language).

---

## 2. Repository Map

| Path | Purpose |
| :--- | :--- |
| `AGENTS.md` | This file — primary instructions and invariants for AI agents. |
| `README.md` | High-level project overview and quick links. |
| `docs/VISION_AND_OBJECTIVES.md` | Strategic goals, guiding principles, non-goals, and confirmed decisions. |
| `docs/DOMAIN_MODEL.md` | Recursive asset hierarchy, required/optional fields, and maintenance records. |
| `docs/VAULT_SCHEMA.md` | Obsidian vault directory layout and file formats. |
| `docs/ROADMAP.md` | Phased delivery milestones from foundation to production. |
| `docs/adr/` | Architecture Decision Records (index in `docs/adr/README.md`). |
| `.env.example` | Required environment variables template (no secrets). |

*(Application directories `web/`, `functions/`, and `packages/domain/` will be added in Phase 1.)*

---

## 3. Agent Workflow Rules

1. **Check ADRs First**: Before proposing or implementing structural changes, read `docs/adr/README.md` and any relevant ADRs.
2. **Record Significant Decisions**: Any decision affecting auth, storage, data schema, hosting, or frontend/backend stack MUST be documented as an ADR in `docs/adr/NNNN-short-title.md` using `docs/adr/0000-template.md`.
3. **Resolve `Proposed` ADRs Before Building**: Do not silently assume answers to open architectural questions marked `Proposed` or `Open` — confirm them with the user first.
4. **Keep Vault Portability Intact**: Whenever modifying the data model or attachment handling, verify that Obsidian links (relative paths or wikilinks) and CSV schemas remain clean and self-contained.
5. **Security Hygiene**: Verify `.gitignore` covers any new secret or local emulator artifacts. Never log credentials, OAuth tokens, or private keys.
6. **Small, Verifiable Increments**: Prefer vertical slices (e.g., Auth + RBAC -> Read-only Vault viewer -> Asset CRUD -> Invoices + ZIP export) over large speculative rewrites.
