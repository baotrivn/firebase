# AGENTS.md — Agentic Guide for `baotrivn.web.app`

This repository contains the architecture, documentation, and source code for **BaoTriVN** (`baotrivn.web.app`), a multilingual maintenance and asset management portal hosted on the **free Firebase Spark plan** (Hosting + Auth + Firestore), with **one-click browser-side Obsidian vault ZIP export** and Google Drive links for invoices/PDFs.

---

## 1. Non-Negotiable Architectural Invariants

Every agent and contributor working in this repository MUST respect these invariants unless explicitly superseded by a new `Accepted` ADR:

1. **100% Free Firebase Spark Plan Compatibility**:
   - Do NOT introduce Cloud Functions, Firebase Storage buckets, or any Blaze-only GCP service without an explicit new `Accepted` ADR (see [ADR-0007](docs/adr/0007-spark-plan-firestore-and-browser-obsidian-export.md)).
2. **Obsidian-Compatible Portability**:
   - Exporting the vault as a ZIP directly from the web portal MUST produce plain, human-readable Markdown files with YAML frontmatter (`objects/<id>.md`), UTF-8 CSV ledgers (`ledgers/assets-index.csv`, `ledgers/maintenance-log.csv`), and `.obsidian/app.json` that open cleanly in Obsidian with zero conversion steps (see [ADR-0003](docs/adr/0003-obsidian-vault-as-source-of-truth.md)).
3. **Allowlist + RBAC Enforced in `firestore.rules`**:
   - Firebase Authentication restricts portal access to an explicit allowlist in Firestore (`allowlist_users/{email}`) with three roles: `admin`, `editor`, and `viewer` (see [ADR-0001](docs/adr/0001-firebase-hosting-and-auth-allowlist.md) and [ADR-0007](docs/adr/0007-spark-plan-firestore-and-browser-obsidian-export.md)).
   - Never rely solely on client-side UI checks; `firestore.rules` MUST enforce role permissions on every read and write.
4. **Immutable Internal IDs & Flat Physical Export**:
   - Every asset has a mandatory immutable `id` and a human-readable `name`, with logical hierarchy via `parent_id` and Obsidian `[[wikilinks]]` (see [ADR-0004](docs/adr/0004-hierarchical-asset-data-model.md)).
5. **Language Policy**:
   - **Code, file names, folder names, internal IDs, YAML keys, CSV headers, ADRs, and technical docs**: English only.
   - **User Interface (i18n)**: English (`en`) primary, designed from day one with `i18next` for Vietnamese (`vi`) and future locales (see [ADR-0005](docs/adr/0005-frontend-stack-and-i18n.md)).
   - **Human-to-agent discussion**: English or German (matching the user's language).

---

## 2. Repository Map

| Path | Purpose |
| :--- | :--- |
| `AGENTS.md` | This file — primary instructions and invariants for AI agents. |
| `README.md` | High-level project overview, setup, and Spark deployment guide. |
| `firebase.json` / `firestore.rules` | Firebase Hosting + Firestore Spark configuration and RBAC security rules. |
| `packages/domain/` | Shared pure TypeScript domain model, Markdown/YAML & CSV serializers, tree builder, and unit tests. |
| `web/` | React + TypeScript + Vite + Tailwind + `i18next` SPA with Firestore client & in-browser Obsidian ZIP export. |
| `docs/` | Vision, Domain Model, Vault Schema, Roadmap, and ADRs (`docs/adr/`). |
| `.env.example` | Required Firebase web app environment variables template (no secrets). |

---

## 3. Agent Workflow Rules

1. **Check ADRs First**: Before proposing or implementing structural changes, read `docs/adr/README.md` and any relevant ADRs.
2. **Record Significant Decisions**: Any decision affecting auth, storage, data schema, hosting, or stack MUST be documented as an ADR in `docs/adr/NNNN-short-title.md` using `docs/adr/0000-template.md`.
3. **Keep Vault Portability Intact**: Whenever modifying the data model or attachment links, verify that the browser-exported Obsidian ZIP remains clean and self-contained.
4. **Security Hygiene**: Never commit `.env`, `.env.local`, or service account keys. Keep `firestore.rules` strict (default deny).
5. **Small, Verifiable Increments**: Run `npm test && npm run build` before finishing changes.
