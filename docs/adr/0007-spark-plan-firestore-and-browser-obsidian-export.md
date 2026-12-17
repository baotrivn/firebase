# ADR-0007: Spark-Plan Architecture (Firestore + RBAC Rules + Browser Obsidian Export)

- **Status**: Accepted
- **Date**: 2026-12-18
- **Deciders**: Project Owner
- **Supersedes**: [ADR-0006](0006-firebase-storage-vs-google-drive-role.md)

## Context

The Firebase Blaze plan requires a billing activation fee (800,000 VND) that is unnecessary for a personal/family maintenance portal. Staying on the **100% free Firebase Spark plan** provides Firebase Hosting (`baotrivn.web.app`), Firebase Authentication (Google Sign-In), and Cloud Firestore at zero cost, while excluding Cloud Functions v2 and Firebase Storage buckets.

## Decision

1. **Hosting + Auth + Firestore Only (100% Spark-Compatible)**:
   - Deploy the React + TypeScript + Vite SPA to **Firebase Hosting** (`baotrivn.web.app`).
   - Use **Firebase Authentication** (Google Sign-In) for multi-account login.
   - Store canonical asset records (`assets/{id}`), maintenance logs (`maintenance_logs/{id}`), and allowlist roles (`allowlist_users/{email}`) in **Cloud Firestore**.
2. **Server-Side RBAC via Firestore Security Rules (`firestore.rules`)**:
   - Enforce allowlist membership and `admin` / `editor` / `viewer` permissions directly in `firestore.rules` using the authenticated user's verified email (`request.auth.token.email`).
   - No Cloud Functions backend is required; `firebase deploy` deploys only Hosting and Firestore rules/indexes.
3. **Invoices & PDFs via Google Drive Links**:
   - Instead of uploading binary files to Firebase Storage, assets and maintenance log entries store structured external links (e.g., Google Drive share links to PDFs/invoices/photos) alongside optional title, type (`invoice` | `manual` | `photo` | `other`), and date.
4. **Vendor-Agnostic Obsidian Vault Export in the Browser**:
   - Clicking **Export Vault (ZIP)** in the web portal reads all assets and maintenance logs from Firestore, serializes them via `@baotrivn/domain` into Obsidian-compatible Markdown + YAML frontmatter (`objects/<id>.md`), CSV ledgers (`ledgers/assets-index.csv`, `ledgers/maintenance-log.csv`), `README.md`, and `.obsidian/app.json`, and generates a downloadable `.zip` archive directly in the browser using `jszip`.

## Alternatives Considered

- **Upgrade to Blaze plan**: Rejected for now due to the 800,000 VND activation fee.

## Consequences

### Positive
- \$0 / 0 VND ongoing and upfront cost on the Firebase Spark plan.
- Simpler architecture (no Cloud Functions deployment, no Artifact Registry container cleanup).
- Preserves full Obsidian portability via one-click in-browser ZIP export.
- Preserves full `admin` / `editor` / `viewer` RBAC enforced server-side by Firestore Security Rules.

### Negative / Risks
- Invoices/PDFs are linked (e.g., Google Drive URLs) rather than embedded directly as binary files inside the exported ZIP.
- First bootstrap `admin` user must be added once manually in the Firebase Console (`allowlist_users/{email}` document) before managing additional users in the UI.
