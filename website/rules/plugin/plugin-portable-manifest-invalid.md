---
description: "A portable plugin.json does not match the Agent Plugins manifest schema"
---

# plugin-portable-manifest-invalid

<RuleHeader description="A portable plugin.json does not match the Agent Plugins manifest schema" severity="error" :fixable="false" :configurable="false" category="Plugin" />

<llm-only>

Severity: error · Recommended: error · Fixable: no · Configurable: no

</llm-only>

[Agent Plugins manifests](/validators/plugin) · Enabled in recommended · [All rules in this category](/rules/overview#plugin)

## Rule Details

A portable plugin manifest is a root `plugin.json` whose `$schema` is an Agent Plugins manifest schema, such as `https://agent-plugins.org/schemas/1.1.0/plugin.schema.json`. Codex reads it as the main manifest, and other Agent Plugins clients read it too. This rule checks the manifest against the schema for the version `$schema` names: `name` is required and uses 1 to 64 lowercase letters, digits, hyphens and periods, the metadata fields are strings, `author` has only `name`, `email` and `url`, `keywords` is a list of strings, and each `extensions` entry is an object. A `$schema` for a version newer than claudelint knows is checked against the latest version it knows. Unknown top-level keys are reported separately by `plugin-portable-manifest-unknown-keys`, because the specification has clients ignore them.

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

Fix the field reported. Use the canonical `$schema` identifier for your specification version, and a lowercase hyphenated `name`.

## Options

This rule does not have any configuration options.

## Configure this rule

To disable this rule, merge this [rule setting](/guide/configuration#rules) into your configuration. Keep your existing preset.

```json
{
  "extends": "claudelint:recommended",
  "rules": {
    "plugin-portable-manifest-invalid": "off"
  }
}
```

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
