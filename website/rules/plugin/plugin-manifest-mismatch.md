---
description: "A plugin's manifests disagree on its name or version"
---

# plugin-manifest-mismatch

<RuleHeader description="A plugin's manifests disagree on its name or version" severity="error" :fixable="false" :configurable="false" category="Plugin" />

<llm-only>

Severity: error · Recommended: error · Fixable: no · Configurable: no

</llm-only>

[Claude Code, Codex and portable manifests](/validators/plugin) · Enabled in recommended · [All rules in this category](/rules/overview#plugin)

## Rule Details

A plugin can ship a portable root `plugin.json` (Agent Plugins), `.claude-plugin/plugin.json` for Claude Code and `.codex-plugin/plugin.json` for Codex. They describe one plugin, so their `name` and `version` should match. This rule compares the manifests in each plugin folder. Each manifest reports the fields where it differs from another and names those files, with every value in the fix suggestion, so the mismatch shows up even when you lint only one of the files. A field missing from a manifest is not compared, and a root `plugin.json` counts only when its `$schema` is an Agent Plugins manifest schema. Descriptions are not compared, because publishers often word them for each agent.

### Incorrect

`plugin.json` declares version 1.2.0

```json
{ "$schema": "https://agent-plugins.org/schemas/1.1.0/plugin.schema.json", "name": "notes", "version": "1.2.0" }
```

`.codex-plugin/plugin.json` still declares 1.1.0

```json
{ "name": "notes", "version": "1.1.0" }
```

### Correct

`plugin.json` declares version 1.2.0

```json
{ "$schema": "https://agent-plugins.org/schemas/1.1.0/plugin.schema.json", "name": "notes", "version": "1.2.0" }
```

`.codex-plugin/plugin.json` declares the same version

```json
{ "name": "notes", "version": "1.2.0" }
```

## How To Fix

Update every manifest to the same value, ideally from one script that bumps them together.

## Options

This rule does not have any configuration options.

## Configure this rule

To disable this rule, merge this [rule setting](/guide/configuration#rules) into your configuration. Keep your existing preset.

```json
{
  "extends": "claudelint:recommended",
  "rules": {
    "plugin-manifest-mismatch": "off"
  }
}
```

## Related Rules

- [`plugin-portable-manifest-invalid`](/rules/plugin/plugin-portable-manifest-invalid)
- [`plugin-codex-manifest-invalid`](/rules/plugin/plugin-codex-manifest-invalid)

## Resources

- [Rule Implementation](https://github.com/pdugan20/claudelint/blob/main/src/rules/plugin/plugin-manifest-mismatch.ts)
- [Rule Tests](https://github.com/pdugan20/claudelint/blob/main/tests/rules/plugin/plugin-manifest-mismatch.test.ts)

## Version

Available since: v0.15.0
