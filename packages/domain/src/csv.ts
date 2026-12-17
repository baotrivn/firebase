import type { AssetRecord, MaintenanceLogEntry } from "./types.js";

export const MAINTENANCE_LOG_HEADERS = [
  "entry_id",
  "asset_id",
  "date",
  "type",
  "summary",
  "cost",
  "currency",
  "performed_by",
  "invoice_path",
  "notes",
] as const;

export const ASSETS_INDEX_HEADERS = [
  "id",
  "name",
  "parent_id",
  "category",
  "status",
  "purchase_date",
  "purchase_price",
  "currency",
  "last_maintenance",
  "next_maintenance",
  "updated_at",
] as const;

function escapeCsvCell(value: string | number | null | undefined): string {
  if (value === null || value === undefined) return "";
  const str = String(value);
  if (/[",\r\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

/**
 * RFC 4180 CSV parser supporting quoted fields, escaped quotes, and embedded newlines.
 */
export function parseCsvRows(csvText: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = "";
  let inQuotes = false;

  for (let i = 0; i < csvText.length; i++) {
    const ch = csvText[i];
    const next = csvText[i + 1];

    if (inQuotes) {
      if (ch === '"' && next === '"') {
        cell += '"';
        i++;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        cell += ch;
      }
    } else {
      if (ch === '"') {
        inQuotes = true;
      } else if (ch === ",") {
        row.push(cell);
        cell = "";
      } else if (ch === "\r" && next === "\n") {
        row.push(cell);
        rows.push(row);
        row = [];
        cell = "";
        i++;
      } else if (ch === "\n") {
        row.push(cell);
        rows.push(row);
        row = [];
        cell = "";
      } else {
        cell += ch;
      }
    }
  }

  if (cell.length > 0 || row.length > 0) {
    row.push(cell);
    rows.push(row);
  }

  return rows.filter((r) => r.some((c) => c.trim().length > 0));
}

export function parseMaintenanceLogCsv(csvText: string): MaintenanceLogEntry[] {
  const rows = parseCsvRows(csvText);
  if (rows.length <= 1) return [];

  const header = rows[0].map((h) => h.trim());
  const indexOf = (col: string) => header.indexOf(col);

  return rows.slice(1).map((cols) => {
    const get = (col: string) => {
      const idx = indexOf(col);
      return idx >= 0 && idx < cols.length ? cols[idx].trim() : "";
    };

    const rawCost = get("cost");
    const parsedCost = rawCost !== "" ? Number(rawCost) : undefined;

    return {
      entry_id: get("entry_id"),
      asset_id: get("asset_id"),
      date: get("date"),
      type: get("type"),
      summary: get("summary"),
      cost: Number.isFinite(parsedCost) ? parsedCost : undefined,
      currency: get("currency") || undefined,
      performed_by: get("performed_by") || undefined,
      invoice_path: get("invoice_path") || undefined,
      notes: get("notes") || undefined,
    };
  });
}

export function serializeMaintenanceLogCsv(entries: MaintenanceLogEntry[]): string {
  const lines = [MAINTENANCE_LOG_HEADERS.join(",")];
  for (const e of entries) {
    lines.push(
      [
        escapeCsvCell(e.entry_id),
        escapeCsvCell(e.asset_id),
        escapeCsvCell(e.date),
        escapeCsvCell(e.type),
        escapeCsvCell(e.summary),
        escapeCsvCell(e.cost),
        escapeCsvCell(e.currency),
        escapeCsvCell(e.performed_by),
        escapeCsvCell(e.invoice_path),
        escapeCsvCell(e.notes),
      ].join(",")
    );
  }
  return `${lines.join("\n")}\n`;
}

export function serializeAssetsIndexCsv(assets: AssetRecord[]): string {
  const sorted = [...assets].sort((a, b) => a.frontmatter.name.localeCompare(b.frontmatter.name));
  const lines = [ASSETS_INDEX_HEADERS.join(",")];
  for (const asset of sorted) {
    const fm = asset.frontmatter;
    lines.push(
      [
        escapeCsvCell(fm.id),
        escapeCsvCell(fm.name),
        escapeCsvCell(fm.parent_id),
        escapeCsvCell(fm.category),
        escapeCsvCell(fm.status),
        escapeCsvCell(fm.purchase_date),
        escapeCsvCell(fm.purchase_price),
        escapeCsvCell(fm.currency),
        escapeCsvCell(fm.last_maintenance),
        escapeCsvCell(fm.next_maintenance),
        escapeCsvCell(fm.updated_at),
      ].join(",")
    );
  }
  return `${lines.join("\n")}\n`;
}
