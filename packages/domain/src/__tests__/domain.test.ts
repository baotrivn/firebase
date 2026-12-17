import test from "node:test";
import assert from "node:assert/strict";
import {
  buildAssetTree,
  generateId,
  parseAssetMarkdown,
  parseMaintenanceLogCsv,
  serializeAssetMarkdown,
  serializeMaintenanceLogCsv,
  wouldCreateCycle,
  type AssetRecord,
} from "../index.js";

test("parseAssetMarkdown and serializeAssetMarkdown preserve custom YAML keys and body", () => {
  const input = `---
schema_version: 1
id: obj-03ac1
name: Split AC Unit
parent_id: obj-02liv
custom_obsidian_prop: keep-me
---

# Split AC Unit

Custom user notes written in Obsidian.
- [Invoice](../attachments/invoices/2026/2026-09-01_obj-03ac1_service.pdf)
`;

  const parsed = parseAssetMarkdown(input, "objects/obj-03ac1.md");
  assert.equal(parsed.frontmatter.id, "obj-03ac1");
  assert.equal(parsed.frontmatter.name, "Split AC Unit");
  assert.equal(parsed.frontmatter.custom_obsidian_prop, "keep-me");
  assert.match(parsed.body, /Custom user notes written in Obsidian/);

  const serialized = serializeAssetMarkdown(parsed);
  const reparsed = parseAssetMarkdown(serialized, "objects/obj-03ac1.md");
  assert.equal(reparsed.frontmatter.custom_obsidian_prop, "keep-me");
  assert.equal(reparsed.frontmatter.parent, "[[obj-02liv]]");
  assert.deepEqual(reparsed.frontmatter.aliases, ["Split AC Unit"]);
  assert.match(reparsed.body, /Custom user notes written in Obsidian/);
});

test("buildAssetTree builds nested hierarchy and wouldCreateCycle detects cycles", () => {
  const makeAsset = (id: string, name: string, parent_id: string | null): AssetRecord => ({
    vaultPath: `objects/${id}.md`,
    body: `# ${name}`,
    frontmatter: { schema_version: 1, id, name, parent_id },
  });

  const assets = [
    makeAsset("obj-apt", "Vacation Apartment", null),
    makeAsset("obj-room", "Living Room", "obj-apt"),
    makeAsset("obj-srv", "Homeserver", "obj-room"),
  ];

  const tree = buildAssetTree(assets);
  assert.equal(tree.length, 1);
  assert.equal(tree[0].asset.frontmatter.id, "obj-apt");
  assert.equal(tree[0].children[0].asset.frontmatter.id, "obj-room");
  assert.equal(tree[0].children[0].children[0].asset.frontmatter.id, "obj-srv");

  assert.equal(wouldCreateCycle(assets, "obj-apt", "obj-srv"), true);
  assert.equal(wouldCreateCycle(assets, "obj-srv", "obj-srv"), true);
  assert.equal(wouldCreateCycle(assets, "obj-srv", "obj-apt"), false);
  assert.equal(wouldCreateCycle(assets, "obj-srv", null), false);
});

test("maintenance log CSV round-trips commas and quotes safely", () => {
  const entries = [
    {
      entry_id: "mnt-1",
      asset_id: "obj-03ac1",
      date: "2026-09-01",
      type: "cleaning",
      summary: 'Cleaned filters, checked "R32" pressure',
      cost: 450000,
      currency: "VND",
      performed_by: "Local HVAC Tech",
      invoice_path: "attachments/invoices/2026/2026-09-01_obj-03ac1_ac-service.pdf",
      notes: "All good",
    },
  ];

  const csv = serializeMaintenanceLogCsv(entries);
  const parsed = parseMaintenanceLogCsv(csv);
  assert.deepEqual(parsed, entries);
});

test("generateId produces unique prefixed IDs", () => {
  const a = generateId("obj");
  const b = generateId("obj");
  assert.match(a, /^obj-[0-9a-z]{14}$/);
  assert.notEqual(a, b);
});
