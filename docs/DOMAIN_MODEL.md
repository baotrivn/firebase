# Domain Model — Assets & Maintenance Records

This document defines the first-iteration data model for **BaoTriVN**. Every field uses canonical English keys so the underlying Obsidian Markdown frontmatter and CSV files stay clean, predictable, and language-agnostic.

---

## 1. Asset (`Object`)

An **Asset** (referred to as an "object" in early notes) represents any physical or logical item being tracked — e.g., a `Vacation Apartment`, a `Living Room`, a `Homeserver`, an `Air Conditioner`, or a `Water Heater`.

### Mandatory Fields

| Field | Type | Description |
| :--- | :--- | :--- |
| `id` | `string` (immutable) | Unique, URL- & filename-safe internal identifier (e.g., `obj-01j9x7k3m2`). Never changes after creation. |
| `name` | `string` | Human-readable public display name (e.g., `"Vacation Apartment Da Nang"` or `"Homeserver Proxmox"`). |

### Structural / Hierarchy Fields (Optional, with sensible defaults)

| Field | Type | Default | Description |
| :--- | :--- | :--- | :--- |
| `parent_id` | `string \| null` | `null` | Internal ID of the containing asset (`null` for root-level assets). |
| `parent` | `string \| null` | `null` | Obsidian wikilink to the parent note (e.g., `"[[obj-01j9x7a001]]"`), auto-maintained by the app for Obsidian navigation. |
| `category` | `string` | `"general"` | Freeform or suggested category (`property`, `room`, `appliance`, `it_hardware`, `vehicle`, `infrastructure`, `general`). |
| `status` | `string` | `"active"` | Lifecycle status: `active`, `needs_maintenance`, `in_repair`, `retired`, `sold`. |
| `tags` | `string[]` | `[]` | Freeform tags (also natively supported by Obsidian). |

### Optional Detail Fields (Enrich Over Time)

| Field | Type | Example | Description |
| :--- | :--- | :--- | :--- |
| `purchase_date` | `ISO 8601 date` | `2024-06-15` | Date of acquisition. |
| `purchase_price` | `number` | `1250.00` | Numeric purchase cost. |
| `currency` | `ISO 4217` | `EUR` / `VND` / `USD` | Currency for `purchase_price`. |
| `vendor` | `string` | `"MediaMarkt"` | Seller, builder, or supplier. |
| `manufacturer` | `string` | `"Daikin"` | Brand / manufacturer. |
| `model` | `string` | `"FTKC35UAVMV"` | Model name or number. |
| `serial_number` | `string` | `"SN-987654321"` | Serial number or VIN. |
| `warranty_until` | `ISO 8601 date` | `2027-06-15` | Warranty expiration date. |
| `last_maintenance` | `ISO 8601 date` | `2026-09-01` | Most recent maintenance date (can be auto-derived from maintenance log). |
| `next_maintenance` | `ISO 8601 date` | `2027-03-01` | Next planned maintenance date. |
| `maintenance_interval_days` | `number` | `180` | Suggested recurrence interval in days. |
| `location_note` | `string` | `"2nd floor, wall above desk"` | Extra placement details within parent. |
| `custom_fields` | `Record<string, string \| number \| boolean>` | `{ "ip_address": "192.168.1.10" }` | Extensible key-value properties preserved cleanly in YAML. |

### Audit Metadata (Auto-Managed)

| Field | Type | Description |
| :--- | :--- | :--- |
| `schema_version` | `number` | Currently `1`. Enables safe future migrations. |
| `created_at` | `ISO 8601 timestamp` | Creation timestamp (UTC). |
| `updated_at` | `ISO 8601 timestamp` | Last modification timestamp (UTC). |
| `updated_by` | `string` | Email or display identifier of the user who last edited the record. |

---

## 2. Example Hierarchy

```text
Vacation Apartment (id: obj-01apt, parent_id: null)
├── Living Room (id: obj-02liv, parent_id: obj-01apt)
│   ├── Split AC Unit (id: obj-03ac1, parent_id: obj-02liv)
│   └── Smart TV (id: obj-04tv1, parent_id: obj-02liv)
└── Utility Closet (id: obj-05utl, parent_id: obj-01apt)
    └── Fiber Router (id: obj-06rtr, parent_id: obj-05utl)

Homeserver (id: obj-07srv, parent_id: null)
├── NVMe Boot Drive (id: obj-08ssd, parent_id: obj-07srv)
└── UPS Battery (id: obj-09ups, parent_id: obj-07srv)
```

### Integrity Rules
1. **No Cycles**: An asset cannot be its own ancestor (`A -> B -> A` is rejected).
2. **Safe Deletion / Archiving**: Deleting an asset that has children requires an explicit user choice: either **reparent children** to the grandparent, **archive** (`status: retired`), or **cascade delete** (explicit confirmation).

---

## 3. Maintenance Log Entry (CSV Ledger)

Stored in `ledgers/maintenance-log.csv` (and summarized in the asset's Markdown note if desired):

| Column | Type | Required | Example |
| :--- | :--- | :--- | :--- |
| `entry_id` | `string` | Yes | `mnt-01j9x9a1b2` |
| `asset_id` | `string` | Yes | `obj-03ac1` |
| `date` | `YYYY-MM-DD` | Yes | `2026-09-01` |
| `type` | `string` | Yes | `inspection`, `cleaning`, `repair`, `replacement`, `upgrade` |
| `summary` | `string` | Yes | `"Cleaned filters and topped up refrigerant"` |
| `cost` | `number` | No | `450000` |
| `currency` | `ISO 4217` | No | `VND` |
| `performed_by` | `string` | No | `"Local HVAC Tech"` |
| `invoice_path` | `string` | No | `attachments/invoices/2026/2026-09-01_obj-03ac1_ac-service.pdf` |
| `notes` | `string` | No | `"Next cleaning recommended in 6 months"` |

---

## 4. Invoice / Attachment

Attachments (invoices, receipts, manuals, photos) are stored as regular files inside the vault and linked from both the asset Markdown note and (when applicable) the CSV ledger.

- **Naming Convention**: `YYYY-MM-DD_<asset_id>_<short-english-slug>.<ext>`
  - Example: `2026-09-01_obj-03ac1_ac-service.pdf`
- **Why**: Files remain chronologically sortable and human-readable even outside the web app or Obsidian.
