---
description: "engines[\"claude-code\"] must be a semver range"
---

# plugin-engines-invalid-range

<RuleHeader description="engines[&quot;claude-code&quot;] must be a semver range" severity="error" :fixable="false" :configurable="false" category="Plugin" />

<llm-only>

Severity: error · Recommended: error · Fixable: no · Configurable: no

</llm-only>

[Claude Code plugin files](/validators/plugin) · Enabled in recommended · [All rules in this category](/rules/overview#plugin)

## Rule Details

The `engines` field lists the Claude Code versions a plugin works on, as a [semver range](https://github.com/npm/node-semver#ranges) under the `claude-code` key. Claude Code reports a value that is not a range and ignores it at load time. This rule checks `engines["claude-code"]` at the top level of `plugin.json` and in each plugin entry of `marketplace.json`, using the same range grammar as npm.

### Incorrect

A version keyword instead of a range

```json
{
  "name": "my-plugin",
  "engines": { "claude-code": "latest" }
}
```

### Correct

A minimum Claude Code version

```json
{
  "name": "my-plugin",
  "engines": { "claude-code": ">=2.1.400" }
}
```

## How To Fix

Write a semver range such as `">=2.1.400"`, `"^2.1"`, or `">=2.1.0 <3.0.0"`, or remove the `engines` field.

## Options

This rule does not have any configuration options.

## Configure this rule

To disable this rule, merge this [rule setting](/guide/configuration#rules) into your configuration. Keep your existing preset.

```json
{
  "extends": "claudelint:recommended",
  "rules": {
    "plugin-engines-invalid-range": "off"
  }
}
```

## Related Rules

- [`plugin-invalid-version`](/rules/plugin/plugin-invalid-version)
- [`plugin-invalid-marketplace-manifest`](/rules/plugin/plugin-invalid-marketplace-manifest)

## Resources

- [Rule Implementation](https://github.com/pdugan20/claudelint/blob/main/src/rules/plugin/plugin-engines-invalid-range.ts)
- [Rule Tests](https://github.com/pdugan20/claudelint/blob/main/tests/rules/plugin/plugin-engines-invalid-range.test.ts)

## Version

Available since: v0.12.0
