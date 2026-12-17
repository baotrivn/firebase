# BaoTriVN (`baotrivn.web.app`)

A multilingual maintenance and asset management portal hosted on the **free Firebase Spark plan** (Hosting + Auth + Firestore), with **one-click browser-side Obsidian vault ZIP export** and Google Drive links for invoices/PDFs.

## Core Idea

- **100% Free Firebase Spark Plan**: Uses Firebase Hosting, Google Sign-In, and Cloud Firestore with server-side RBAC in `firestore.rules` (no Cloud Functions or Blaze billing required).
- **Role-Based Multi-Account Access**: Allowlisted Google accounts with `admin`, `editor`, and `viewer` roles.
- **Zero Lock-In Obsidian Export**: Export your entire asset hierarchy (`objects/<id>.md` with YAML frontmatter + Google Drive PDF links) and tabular CSV ledgers (`ledgers/assets-index.csv`, `ledgers/maintenance-log.csv`) as an Obsidian-ready ZIP directly in your browser.
- **Multilingual**: English canonical schema and identifiers, with UI localization in English (`en`) and Vietnamese (`vi`).

## Quick Setup & Deploy (Spark Plan)

1. **Install dependencies & build**:
   ```bash
   npm install
   npm test
   npm run build
   ```
2. **Configure Firebase web app credentials**:
   Copy `.env.example` to `web/.env.local` and paste your Firebase Web App config from Firebase Console -> Project Settings.
3. **Bootstrap your first Admin user in Firestore**:
   In Firebase Console -> **Firestore Database**, create collection `allowlist_users` and add one document with Document ID = `<your-lowercase-email@gmail.com>` and fields:
   - `email`: `"your-lowercase-email@gmail.com"` (string)
   - `role`: `"admin"` (string)
   - `addedAt`: `"2026-12-18T00:00:00Z"` (string)
4. **Deploy to Firebase Spark**:
   ```bash
   npm run build
   firebase deploy
   ```

## Documentation

- [AGENTS.md](AGENTS.md) — Agentic repository guide, invariants, and workflow rules.
- [Vision & Strategic Objectives](docs/VISION_AND_OBJECTIVES.md)
- [Domain Model](docs/DOMAIN_MODEL.md)
- [Vault Schema](docs/VAULT_SCHEMA.md)
- [Roadmap](docs/ROADMAP.md)
- [Architecture Decision Records (ADRs)](docs/adr/README.md)
