# ADR-0002: Google Drive Access via Backend Proxy & Service Account

- **Status**: Superseded by [ADR-0006](0006-firebase-storage-vs-google-drive-role.md)
- **Date**: 2026-12-18
- **Deciders**: Project Owner

## Context

The initial concept considered storing the canonical Obsidian vault in a dedicated Google Drive folder accessed via a Google Cloud Service Account.

## Decision (Superseded)

During Phase 0 alignment, we confirmed that no **Google Workspace Shared Drive** is available. On personal `@gmail.com` Google Drives, Google enforces a strict Service Account storage quota limitation (`403 storageQuotaExceeded` when Service Accounts attempt to upload/create new files in shared personal folders).

Rather than introducing fragile OAuth2 refresh-token workarounds on personal Drive, we decided in **[ADR-0006](0006-firebase-storage-vs-google-drive-role.md)** to use **Firebase Storage** as the primary vault store behind a pluggable `VaultStorageAdapter` interface.

## Future Re-Activation Path

If Firebase Storage limits or costs ever warrant migrating the vault to Google Drive (e.g., once a Workspace Shared Drive is available), a `GoogleDriveAdapter` implementing `VaultStorageAdapter` can be added without changing the domain model, Obsidian vault layout, or frontend UI.
