import yaml from "js-yaml";
import type { AssetFrontmatter, AssetRecord } from "./types.js";

const FRONTMATTER_REGEX = /^---\r?\n([\s\S]*?)\r?\n---\r?\n?([\s\S]*)$/;

/**
 * Parses an Obsidian Markdown file with YAML frontmatter into an AssetRecord.
 * Preserves unknown frontmatter keys and the Markdown body for round-trip safety.
 */
export function parseAssetMarkdown(content: string, vaultPath: string): AssetRecord {
  const match = content.match(FRONTMATTER_REGEX);
  if (!match) {
    throw new Error(`Invalid asset markdown at "${vaultPath}": missing YAML frontmatter.`);
  }

  const [, rawYaml, rawBody] = match;
  const parsed = yaml.load(rawYaml);
  if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
    throw new Error(`Invalid YAML frontmatter at "${vaultPath}": expected an object.`);
  }

  const record = parsed as Record<string, unknown>;
  if (typeof record.id !== "string" || !record.id.trim()) {
    throw new Error(`Invalid asset frontmatter at "${vaultPath}": missing mandatory "id".`);
  }
  if (typeof record.name !== "string" || !record.name.trim()) {
    throw new Error(`Invalid asset frontmatter at "${vaultPath}": missing mandatory "name".`);
  }

  const frontmatter: AssetFrontmatter = {
    ...record,
    schema_version: typeof record.schema_version === "number" ? record.schema_version : 1,
    id: record.id.trim(),
    name: record.name.trim(),
    parent_id: typeof record.parent_id === "string" && record.parent_id.trim()
      ? record.parent_id.trim()
      : null,
  };

  return {
    frontmatter,
    body: rawBody.replace(/^\r?\n/, ""),
    vaultPath,
  };
}

/**
 * Serializes an AssetRecord back into Obsidian-compatible Markdown with YAML frontmatter.
 * Ensures `aliases` includes the asset name and `parent` wikilink matches `parent_id`.
 */
export function serializeAssetMarkdown(asset: AssetRecord): string {
  const fm: AssetFrontmatter = { ...asset.frontmatter };

  // Keep Obsidian aliases and parent wikilink synchronized
  const existingAliases = Array.isArray(fm.aliases)
    ? fm.aliases.filter((a): a is string => typeof a === "string" && a.trim().length > 0)
    : [];
  if (!existingAliases.includes(fm.name)) {
    fm.aliases = [fm.name, ...existingAliases];
  } else {
    fm.aliases = existingAliases;
  }

  fm.parent = fm.parent_id ? `[[${fm.parent_id}]]` : null;

  // Strip undefined values so YAML stays clean
  const cleanFm: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(fm)) {
    if (value !== undefined) {
      cleanFm[key] = value;
    }
  }

  const yamlStr = yaml.dump(cleanFm, {
    lineWidth: 120,
    noRefs: true,
    quotingType: '"',
    forceQuotes: false,
  });

  const normalizedBody = asset.body.trimEnd();
  return `---\n${yamlStr}---\n\n${normalizedBody}\n`;
}
