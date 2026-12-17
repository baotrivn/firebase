# ADR-0004: Hierarchical Asset Data Model with Immutable IDs

- **Status**: Accepted
- **Date**: 2026-12-18
- **Deciders**: Project Owner

## Context

Users need a flexible hierarchy of maintenance objects: e.g., a `Vacation Apartment` containing `Rooms`, and a `Room` containing a `Homeserver` or `AC Unit`. Assets will be renamed, reorganized, or moved between parents over time. Each object must require only a few mandatory fields (`name`, `id`) while supporting rich optional metadata (`purchase_date`, `last_maintenance`, `price`, etc.).

## Decision

1. **Immutable Internal ID**: Every asset receives a permanent, URL-safe, filesystem-safe internal ID upon creation (e.g., `obj-<ulid>` or `obj-<short-id>`).
2. **Logical Hierarchy via `parent_id`**:
   - Each asset stores `parent_id: null` (for top-level objects) or `parent_id: "<parent-id>"` in its YAML frontmatter, alongside an auto-maintained Obsidian link `parent: "[[<parent-id>]]"` and `aliases: ["<name>"]` for effortless navigation and search in Obsidian.
3. **Flat Physical Storage for Assets (`objects/`)**:
   - Store all asset Markdown files in a single flat `objects/` folder (`objects/<id>.md`), rather than deeply nested folders mirroring the tree.
   - Invoices and attachments live in `attachments/invoices/YYYY/`, `attachments/manuals/`, and `attachments/photos/`.

## Alternatives Considered

- **Nested Folders Mirroring Hierarchy (`objects/apartment/living-room/homeserver/`)**: Rejected — moving or renaming assets requires recursive file moves and link rewrites, risking broken Obsidian links. Since data is accessed primarily via the Web UI or Obsidian, flat `objects/` is cleaner and safer.

## Consequences

### Positive
- Safe, atomic reparenting and renaming without broken links.
- Unlimited hierarchy depth without OS/ZIP path length limits.
- Clean Obsidian Graph View, Properties, and Dataview queries.

### Negative / Risks
- Cycle detection (preventing A -> B -> A) must be enforced by the domain layer and backend whenever `parent_id` is updated.
