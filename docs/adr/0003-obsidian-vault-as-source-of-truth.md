# ADR-0003: Obsidian-Compatible Vault as Source of Truth

- **Status**: Accepted
- **Date**: 2026-12-18
- **Deciders**: Project Owner

## Context

The user wants a pleasant web frontend for managing maintenance assets, while ensuring that the underlying data remains **vendor-agnostic, human-readable, and portable**. Specifically, packing the vault into a ZIP file, unzipping it on another computer, and opening it in **Obsidian** must work immediately without conversion scripts or proprietary databases.

## Decision

1. **Canonical Source of Truth**: The Obsidian-structured vault directory (hosted initially in Firebase Storage per [ADR-0006](0006-firebase-storage-vs-google-drive-role.md)) is the single source of truth for all domain data.
2. **Obsidian Vault Structure**:
   - Asset records are stored as **Markdown (`.md`) files with YAML frontmatter** (fully compatible with Obsidian Properties and Dataview).
   - Tabular ledgers (e.g., maintenance history, asset index) are stored as **UTF-8 CSV (`.csv`) files**.
   - Invoices, receipts, manuals, and photos are stored as standard binary files (`.pdf`, `.png`, `.jpg`) inside the vault and referenced via **Obsidian-compatible relative Markdown links** (e.g., `../attachments/invoices/...`).
   - A minimal `.obsidian/` configuration folder (no machine-specific workspace state) is included so Obsidian opens the folder cleanly.
3. **One-Click ZIP Export**: The portal provides a backend endpoint to stream the entire vault prefix as a `.zip` archive ready to unzip and open in Obsidian.
4. **Strict English Canonical Schema**: Folder names, file names, YAML keys, and CSV headers are always in English.

## Alternatives Considered

- **Firestore as Source of Truth with Periodic Obsidian Export**: Rejected as primary model — risks export drift and weakens the vendor-agnostic file guarantee. (Firestore may still be used for app-only config like user RBAC and an optional rebuildable search/tree cache.)
- **JSON-only storage**: Rejected — not natively pleasant to browse or edit in Obsidian.

## Consequences

### Positive
- Zero vendor lock-in: the exported vault is immediately readable in Obsidian, VS Code, or any text editor.
- Clean separation of concerns: the web UI is a friendly layer over plain files.

### Negative / Risks
- Concurrent edits to the same `.md` or `.csv` file require optimistic concurrency checks (object generation / `ETag`) to prevent silent overwrites.
