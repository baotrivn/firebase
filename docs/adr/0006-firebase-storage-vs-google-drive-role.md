# ADR-0006: Firebase Storage as Primary Vault Store (Pluggable Adapter)

- **Status**: Superseded by [ADR-0007](0007-spark-plan-firestore-and-browser-obsidian-export.md)
- **Date**: 2026-12-18
- **Deciders**: Project Owner
- **Supersedes**: [ADR-0002](0002-google-drive-service-account-backend-proxy.md)

## Context

The project requires storing both structured Obsidian vault files (Markdown + YAML frontmatter, CSV ledgers) and binary attachments (invoices, PDFs, images) in a way that stays vendor-agnostic and exportable as a self-contained Obsidian ZIP archive.

Because no Google Workspace Shared Drive is available, using a Google Drive Service Account on a personal `@gmail.com` Drive would hit Google's `storageQuotaExceeded` restriction. Storing everything in **Firebase Storage** avoids this blocker, keeps security and IAM unified within Firebase, and simplifies initial development.

## Decision

1. **Firebase Storage as Primary Canonical Vault Store**:
   - All canonical vault files — `objects/*.md`, `ledgers/*.csv`, `attachments/invoices/...`, `attachments/manuals/...`, `attachments/photos/...`, `README.md`, and `.obsidian/app.json` — are stored inside the project's Firebase Storage bucket under a dedicated prefix (`vault/`).
   - Direct client access to the `vault/` prefix in Firebase Storage is **blocked** via Storage Security Rules; all reads/writes go through authenticated, RBAC-enforced **Firebase Cloud Functions v2** (using signed URLs only for short-lived authorized downloads/previews if needed).
2. **Pluggable `VaultStorageAdapter` Abstraction**:
   - All backend vault operations go through a minimal `VaultStorageAdapter` interface (`list`, `readText`, `writeText`, `readBinary`, `writeBinary`, `delete`, `exportZipStream`).
   - Phase 1 ships two implementations:
     - `LocalFilesystemAdapter` — reads/writes a local folder (`.local-vault/`) for fast offline development and automated tests.
     - `FirebaseStorageAdapter` — reads/writes the `vault/` prefix in Firebase Storage.
   - If storage limits or costs ever warrant migrating to Google Drive (e.g., Workspace Shared Drive), S3, or Cloudflare R2 in the future, a new adapter can be added without modifying the domain model, vault format, or UI.
3. **Firestore for App-Only Operational Data**:
   - Firestore stores **non-vault operational metadata** only: user allowlist & RBAC roles (`admin` / `editor` / `viewer`), user UI preferences (locale), and an optional **rebuildable metadata cache/index** of the vault for fast tree rendering and search.
   - Any cache in Firestore MUST remain 100% rebuildable from the `vault/` files in Firebase Storage.

## Alternatives Considered

- **Google Drive with Personal Account OAuth2 Refresh Token**: Rejected for now — adds OAuth token lifecycle/revocation fragility when Firebase Storage is already part of the stack and simpler/safer.
- **Split Storage (Drive for Markdown, Firebase Storage for Invoices)**: Rejected — creates split-brain sync bugs and breaks self-contained ZIP export.

## Consequences

### Positive
- Zero split-brain state: one canonical vault store, one-click ZIP export produces a complete Obsidian vault with all invoices intact.
- Unified Firebase IAM, security rules, and local Emulator Suite support.
- Clean future escape hatch to Google Drive or another object store via `VaultStorageAdapter`.

### Negative / Risks
- Storage volume is subject to Firebase Storage free-tier/Blaze pricing limits (monitored; migration path remains open via `VaultStorageAdapter`).
- Cloud Functions ZIP export of very large vaults (gigabytes of photos/PDFs) should stream directly to avoid function memory limits.
