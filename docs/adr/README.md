# Architecture Decision Records (ADRs)

This directory tracks significant architectural decisions for **BaoTriVN (`baotrivn.web.app`)**.

## Status Legend

- **Proposed**: Drafted to frame an important decision; awaiting stakeholder confirmation.
- **Accepted**: Confirmed and active; agents and contributors must follow it.
- **Deprecated**: No longer recommended.
- **Superseded**: Replaced by a newer ADR (linked in the record).

## Index

| ID | Title | Status | Summary |
| :--- | :--- | :--- | :--- |
| [0000](0000-template.md) | ADR Template | Template | Standard template for new ADRs. |
| [0001](0001-firebase-hosting-and-auth-allowlist.md) | Firebase Hosting, Google Auth Allowlist & RBAC | Accepted | Host on `baotrivn.web.app`; allowlisted Google Sign-In with `admin`, `editor`, and `viewer` roles. |
| [0002](0002-google-drive-service-account-backend-proxy.md) | Google Drive Access via Backend Proxy & Service Account | Superseded by [0006](0006-firebase-storage-vs-google-drive-role.md) | Deferred due to lack of Workspace Shared Drive (personal Drive Service Account quota limits). |
| [0003](0003-obsidian-vault-as-source-of-truth.md) | Obsidian-Compatible Vault as Source of Truth | Accepted | Canonical data exportable as Markdown + YAML frontmatter + CSV in an Obsidian-ready ZIP. |
| [0004](0004-hierarchical-asset-data-model.md) | Hierarchical Asset Data Model with Immutable IDs | Accepted | Recursive parent-child objects (`id`, `name`, `parent_id`) exported to flat `objects/` folder. |
| [0005](0005-frontend-stack-and-i18n.md) | Frontend Stack & Multilingual (i18n) Architecture | Accepted | React + Vite + TypeScript + Tailwind SPA with `i18next` (`en` primary, `vi` secondary). |
| [0006](0006-firebase-storage-vs-google-drive-role.md) | Firebase Storage as Primary Vault Store | Superseded by [0007](0007-spark-plan-firestore-and-browser-obsidian-export.md) | Deferred to stay 100% on the free Firebase Spark plan (avoiding Blaze activation fee). |
| [0007](0007-spark-plan-firestore-and-browser-obsidian-export.md) | Spark-Plan Architecture (Firestore + RBAC Rules + Browser Export) | Accepted | Hosting + Auth + Firestore (`firestore.rules` RBAC), Google Drive PDF links, and in-browser Obsidian ZIP export. |

## How to Add a New ADR

1. Copy `0000-template.md` to `NNNN-short-kebab-title.md`.
2. Fill out Context, Decision, Alternatives Considered, and Consequences.
3. Add a row to the Index table above.
