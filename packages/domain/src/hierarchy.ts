import type { AssetRecord, AssetTreeNode } from "./types.js";

/**
 * Checks whether setting `assetId.parent_id = candidateParentId` would create a cycle.
 */
export function wouldCreateCycle(
  assets: AssetRecord[],
  assetId: string,
  candidateParentId: string | null
): boolean {
  if (!candidateParentId) return false;
  if (candidateParentId === assetId) return true;

  const byId = new Map(assets.map((a) => [a.frontmatter.id, a]));
  const visited = new Set<string>([assetId]);

  let current: string | null = candidateParentId;
  while (current) {
    if (visited.has(current)) return true;
    visited.add(current);
    const node = byId.get(current);
    current = node?.frontmatter.parent_id ?? null;
  }

  return false;
}

/**
 * Builds a deterministic sorted recursive tree from a flat list of AssetRecords.
 * Orphaned assets (whose parent_id doesn't exist) are surfaced at root level safely.
 */
export function buildAssetTree(assets: AssetRecord[]): AssetTreeNode[] {
  const nodes = new Map<string, AssetTreeNode>();
  for (const asset of assets) {
    nodes.set(asset.frontmatter.id, { asset, children: [] });
  }

  const roots: AssetTreeNode[] = [];
  for (const node of nodes.values()) {
    const parentId = node.asset.frontmatter.parent_id;
    if (parentId && parentId !== node.asset.frontmatter.id && nodes.has(parentId)) {
      nodes.get(parentId)!.children.push(node);
    } else {
      roots.push(node);
    }
  }

  const sortRecursive = (list: AssetTreeNode[]) => {
    list.sort((a, b) => a.asset.frontmatter.name.localeCompare(b.asset.frontmatter.name));
    for (const item of list) {
      sortRecursive(item.children);
    }
  };

  sortRecursive(roots);
  return roots;
}
