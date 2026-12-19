---
description: "Plugin name is required and cannot be empty"
---

# plugin-name-required

<RuleHeader description="Plugin name is required and cannot be empty" severity="error" :fixable="false" :configurable="false" category="Plugin" />

<llm-only>

Severity: error · Recommended: error · Fixable: no · Configurable: no

</llm-only>

[Claude Code plugin files](/validators/plugin) · Enabled in recommended · [All rules in this category](/rules/overview#plugin)

## Rule Details

This rule checks that the plugin.json file has a name property that is a non-empty string. The plugin name is the primary identifier used in the marketplace and by Claude Code when referencing the plugin. A missing or empty name prevents the plugin from being discovered, installed, or referenced correctly.

### Incorrect

Plugin with missing name

```json
{
  "version": "1.0.0",
  "description": "A useful plugin"
}
```

Plugin with empty name

```json
{
  "name": "",
  "version": "1.0.0"
}
```

### Correct

Plugin with a valid name

```json
{
  "name": "my-plugin",
  "version": "1.0.0"
}
```

## How To Fix

Add a name field to plugin.json with a descriptive, non-empty string value that identifies the plugin.

## Options

This rule does not have any configuration options.

## Configure this rule

To disable this rule, merge this [rule setting](/guide/configuration#rules) into your configuration. Keep your existing preset.

```json
{
  "extends": "claudelint:recommended",
  "rules": {
    "plugin-name-required": "off"
  }
}
```

## Related Rules

- [`plugin-invalid-marketplace-manifest`](/rules/plugin/plugin-invalid-marketplace-manifest)

## Resources

- [Rule Implementation](https://github.com/pdugan20/claudelint/blob/main/src/rules/plugin/plugin-name-required.ts)
- [Rule Tests](https://github.com/pdugan20/claudelint/blob/main/tests/rules/plugin/plugin-name-required.test.ts)

## Version

Available since: v0.2.0
