---
description: "A portable plugin.json does not match the Agent Plugins manifest schema"
---

# plugin-portable-manifest-invalid

<RuleHeader description="A portable plugin.json does not match the Agent Plugins manifest schema" severity="error" :fixable="false" :configurable="false" category="Plugin" />

<llm-only>

Severity: error · Recommended: error · Fixable: no · Configurable: no

</llm-only>

[Agent Plugins manifests](/validators/plugin) · Enabled in recommended

## Rule Details

Codex and other Agent Plugins clients read the portable `plugin.json` at the plugin root. Its `$schema` selects the manifest version. For newer versions, claudelint uses the latest schema it supports.

The required `name` accepts 1–64 lowercase letters, digits, hyphens and periods. Validation also covers metadata, `author`, `keywords` and `extensions`. A separate rule reports unknown top-level keys.

### Incorrect

A name with uppercase letters and spaces

```json
{
  "$schema": "https://agent-plugins.org/schemas/1.1.0/plugin.schema.json",
  "name": "My Plugin"
}
```

Keywords as one string

```json
{
  "$schema": "https://agent-plugins.org/schemas/1.1.0/plugin.schema.json",
  "name": "my-plugin",
  "keywords": "research, crm"
}
```

### Correct

A portable manifest with metadata

```json
{
  "$schema": "https://agent-plugins.org/schemas/1.1.0/plugin.schema.json",
  "name": "my-plugin",
  "version": "0.1.0",
  "description": "Bundle reusable skills and MCP servers.",
  "keywords": ["research", "crm"]
}
```

## How To Fix

Use the canonical `$schema` URL and correct the reported field. For a name error, start and end with a letter or digit and avoid `--` and `..`.

## Related Rules

- [`plugin-portable-manifest-unknown-keys`](/rules/plugin/plugin-portable-manifest-unknown-keys)
- [`plugin-codex-manifest-invalid`](/rules/plugin/plugin-codex-manifest-invalid)

## Further Reading

- [Agent Plugins specification](https://agent-plugins.org/specification)

## Resources

- [Rule Implementation](https://github.com/pdugan20/claudelint/blob/main/src/rules/plugin/plugin-portable-manifest-invalid.ts)
- [Rule Tests](https://github.com/pdugan20/claudelint/blob/main/tests/rules/plugin/plugin-portable-manifest-invalid.test.ts)

## Version

Available since: v0.14.0
