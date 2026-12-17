# Vision & Strategic Objectives

## 1. Mission Statement

Build **BaoTriVN** (`baotrivn.web.app`) as a lightweight, pleasant, multilingual maintenance portal that lets authorized users manage real-world assets, their nested sub-assets, maintenance history, and invoices — while keeping **100% of the canonical data in a portable, vendor-agnostic Obsidian vault**.

---

## 2. Strategic Objectives

### SO-1: True Data Ownership & Obsidian Portability
- The web app is a **frontend and workflow layer**, never a proprietary data silo.
- All canonical data resides in a single Obsidian-structured vault (`vault/` prefix in Firebase Storage, abstracted via `VaultStorageAdapter`) using open formats:
  - **Markdown (`.md`) with YAML frontmatter** for asset records and notes.
  - **CSV (`.csv`)** for tabular maintenance logs, expenses, and asset index.
  - **Standard files (`.pdf`, `.jpg`, `.png`)** for invoices, manuals, and photos.
- **Success Criterion**: Clicking "Export Vault (ZIP)" and opening the unzipped folder in Obsidian on any offline computer renders a complete, navigable knowledge base with intact links, properties, and attachments.

### SO-2: Flexible Recursive Asset Hierarchy
- Assets ("objects") can represent anything from real estate (`Vacation Apartment`) to rooms (`Office`) to hardware (`Homeserver`, `AC Unit`).
- Any object can contain child objects to arbitrary depth (practical UI focus: 1–5 levels).
- **Low-Friction Creation**: Only `name` (public display name) and `id` (auto-generated immutable internal ID) are mandatory. All other fields (`purchase_date`, `last_maintenance`, `price`, `warranty_until`, `serial_number`, etc.) are optional and can be enriched over time.

### SO-3: Secure Multi-Account Access & Role-Based Authorization
- Multiple authorized Google accounts can sign in via Firebase Authentication.
- Access is governed by an explicit allowlist with three roles from Phase 1: **`admin`**, **`editor`**, and **`viewer`**.
- All vault storage reads and writes are mediated by RBAC-enforced Firebase Cloud Functions; direct client access to the `vault/` bucket prefix is denied.

### SO-4: Multilingual by Design
- **Canonical Layer (English)**: Folder names, internal IDs, YAML property keys, CSV column headers, and codebase stay strictly in English to prevent schema drift and broken paths.
- **Presentation Layer (i18n)**: UI labels, navigation, validation messages, and date/currency formatting are internationalized from Phase 1 (`en` first, `vi` second).
- **Development Layer**: Team/agent communication in German and English; committed documentation in English.

### SO-5: Maintainable, Agent-Friendly Architecture
- Every major architectural choice is captured in an ADR (`docs/adr/`).
- Clear separation between **domain logic** (`packages/domain/`), **storage adapter** (`VaultStorageAdapter`), and **UI** (`web/`) so the entire system can be developed and tested locally against a plain filesystem folder without touching cloud resources — and migrated to another storage backend later if needed.

---

## 3. Explicit Non-Goals (Scope Guardrails)

To avoid over-engineering and rework in Iteration 1, the following are explicitly **out of scope** for MVP:
- Public self-registration (access is invite/allowlist-only).
- Real-time collaborative rich-text editing (like Google Docs); last-write-wins with optimistic concurrency checks (`ETag` / generation) is sufficient.
- Full ERP/accounting software (keep financial tracking to simple purchase prices, invoice attachments, and CSV expense logs).
- Offline-first mobile sync engine (Obsidian handles offline access via ZIP export).

---

## 4. Confirmed Strategic Decisions (Phase 0)

All five foundational decisions have been confirmed and recorded as `Accepted` ADRs:

1. **Primary Vault Storage (`ADR-0006`, superseding `ADR-0002`)**: Store all Obsidian vault files and binary attachments (invoices, PDFs, images) in **Firebase Storage** behind a pluggable `VaultStorageAdapter` interface. Google Drive migration is deferred until storage limits warrant it.
2. **No Split-Brain Storage (`ADR-0006`)**: Firebase Storage (`vault/`) is the single canonical source of truth; Firestore holds only app-only metadata (user allowlist/RBAC, preferences, optional rebuildable cache).
3. **RBAC from Day One (`ADR-0001`)**: Support `admin`, `editor`, and `viewer` roles for allowlisted Google accounts from Phase 1.
4. **Flat Physical Asset Folder (`ADR-0004`)**: Store asset notes in `objects/<id>.md` with logical hierarchy via `parent_id` + Obsidian `[[wikilinks]]` so renaming/reparenting never breaks links.
5. **Stack (`ADR-0005`)**: React + TypeScript + Vite + Tailwind + `i18next` on Firebase Hosting, with TypeScript Firebase Cloud Functions v2 and a shared `packages/domain/` workspace.
