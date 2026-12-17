# Vault Schema — Obsidian-Compatible Directory Layout

This document defines the physical folder and file layout inside the canonical vault root (`vault/` prefix in Firebase Storage, `.local-vault/` during local development, or the root of an exported ZIP archive). It is designed so that **unzipping an exported vault and opening it in Obsidian works immediately**.

---

## 1. Directory Structure

```text
BaoTriVN-Vault/                          # Firebase Storage "vault/" prefix (root of exported ZIP)
├── README.md                            # Vault overview & Obsidian entry note (Dashboard)
├── objects/                             # One Markdown file per asset (flat for stable links)
│   ├── obj-01apt.md                     # e.g., Vacation Apartment
│   ├── obj-02liv.md                     # e.g., Living Room (parent_id: obj-01apt)
│   ├── obj-03ac1.md                     # e.g., Split AC Unit (parent_id: obj-02liv)
│   └── obj-07srv.md                     # e.g., Homeserver
├── ledgers/                             # Vendor-agnostic tabular CSV datasets
│   ├── assets-index.csv                 # Auto-generated flat table of all assets (Excel/Sheets friendly)
│   └── maintenance-log.csv              # Canonical append-friendly log of all maintenance events
├── attachments/                         # All binary documents & media
│   ├── invoices/
│   │   ├── 2025/
│   │   └── 2026/
│   │       └── 2026-09-01_obj-03ac1_ac-service.pdf
│   ├── manuals/
│   │   └── obj-03ac1_daikin-manual.pdf
│   └── photos/
│       └── obj-01apt_exterior.jpg
└── .obsidian/                           # Minimal, portable Obsidian config (no machine-local workspace.json)
    └── app.json
```

> **Note on `objects/` naming**: Using `objects/<id>.md` guarantees that renaming an asset's public `name` NEVER requires renaming files or rewriting wikilinks. Obsidian's `aliases` frontmatter property (populated with the asset's `name`) lets you search and link by human name in Obsidian effortlessly.

---

## 2. Example Asset Markdown File (`objects/obj-03ac1.md`)

```markdown
---
schema_version: 1
id: obj-03ac1
name: Split AC Unit (Living Room)
aliases:
  - Split AC Unit (Living Room)
parent_id: obj-02liv
parent: "[[obj-02liv]]"
category: appliance
status: active
purchase_date: 2024-06-15
purchase_price: 11500000
currency: VND
manufacturer: Daikin
model: FTKC35UAVMV
serial_number: SN-987654321
warranty_until: 2026-06-15
last_maintenance: 2026-09-01
next_maintenance: 2027-03-01
maintenance_interval_days: 180
tags:
  - asset
  - appliance
  - hvac
created_at: 2026-01-10T08:00:00Z
updated_at: 2026-09-01T14:22:00Z
updated_by: owner@example.com
---

# Split AC Unit (Living Room)

Installed on the north wall of the living room. Uses R32 refrigerant.

## Documents & Invoices

- [2024-06-15 Purchase Invoice](../attachments/invoices/2024/2024-06-15_obj-03ac1_purchase.pdf)
- [2026-09-01 AC Service Invoice](../attachments/invoices/2026/2026-09-01_obj-03ac1_ac-service.pdf)
- [Daikin User Manual](../attachments/manuals/obj-03ac1_daikin-manual.pdf)

## Notes

Freeform Markdown notes written either in the BaoTriVN web portal or directly in Obsidian.
The web app preserves user-written Markdown body content intact when updating frontmatter fields.
```

---

## 3. Round-Trip Safety Rules (Web App <-> Obsidian)

Because users may inspect, archive, or re-import exported vaults in Obsidian:
1. **Preserve Unknown YAML Keys**: When the web app updates an asset's frontmatter, it MUST preserve any extra custom YAML properties a user added in Obsidian.
2. **Preserve Markdown Body**: Updating structured fields (e.g., `last_maintenance` or `price`) MUST NOT overwrite freeform Markdown notes below the frontmatter.
3. **Standard Relative Links**: Always use standard Markdown relative paths (`../attachments/...`) for binary files so they work in Obsidian, GitHub, VS Code, and standard Markdown viewers alike.
4. **CSV Hygiene**: All CSV files use UTF-8, LF line endings, RFC 4180 quoting, and stable English column headers.
