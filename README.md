# BaoTriVN (`baotrivn.web.app`)

A multilingual maintenance and asset management portal hosted on **Firebase**, providing a clean web frontend over a **vendor-agnostic, Obsidian-compatible vault stored in Firebase Storage** (with a pluggable storage adapter for future migration if needed).

## Core Idea

- **Pleasant Web Frontend**: Public welcome page, multi-account Google Sign-In with `admin` / `editor` / `viewer` roles, and a structured UI to create, browse, and maintain hierarchical assets (e.g., `Vacation Apartment` -> `Living Room` -> `Homeserver`).
- **Zero Lock-In Data**: All canonical asset records (Markdown + YAML frontmatter), maintenance tables (CSV), and invoices/receipts live in an **Obsidian-compatible vault structure** in Firebase Storage (`vault/`). You can export the entire vault as a ZIP at any time, unzip it on any computer, and open it directly in Obsidian.
- **Pluggable Storage**: Backend operations run through a `VaultStorageAdapter` interface (`FirebaseStorageAdapter` in production, `LocalFilesystemAdapter` for local dev/testing, with a clean path to Google Drive or other backends if storage limits are ever reached).
- **Multilingual**: English canonical structure and identifiers, with UI localization built from day one for English (`en`) and Vietnamese (`vi`).

## Documentation

- [AGENTS.md](AGENTS.md) — Agentic repository guide, invariants, and workflow rules.
- [Vision & Strategic Objectives](docs/VISION_AND_OBJECTIVES.md) — Goals, non-goals, and confirmed strategic decisions.
- [Domain Model](docs/DOMAIN_MODEL.md) — Recursive asset hierarchy, mandatory/optional fields, and maintenance logs.
- [Vault Schema](docs/VAULT_SCHEMA.md) — Obsidian-compatible vault folder layout and file formats.
- [Roadmap](docs/ROADMAP.md) — Phased delivery plan.
- [Architecture Decision Records (ADRs)](docs/adr/README.md) — Accepted and superseded architectural decisions.

## Project Status

**Phase 0 Complete — Ready for Phase 1 Scaffolding.**
All foundational ADRs (`0001`–`0006`) are confirmed and `Accepted`. Next step: scaffold the monorepo (`web/`, `functions/`, `packages/domain/`), Firebase Auth + RBAC, and the Walking Skeleton vault viewer.
