## Summary

Briefly describe what changed and why.

## Related ADRs / Docs

- [ ] Checked `docs/adr/README.md` for relevant architectural constraints.
- [ ] Added or updated an ADR if this PR introduces a significant architectural decision.

## Verification Checklist

- [ ] **Obsidian Portability**: Any changes to Markdown frontmatter, CSV ledgers, or attachment paths preserve ZIP/Obsidian round-trip compatibility.
- [ ] **Security & RBAC**: No credentials or `.env` files are included; backend endpoints enforce allowlist + `admin` / `editor` / `viewer` roles and access storage only via `VaultStorageAdapter`.
- [ ] **i18n**: All new UI text uses translation keys (no hardcoded user-facing strings).
- [ ] **English Canonical Schema**: Code, folders, YAML keys, and CSV headers remain in English.
