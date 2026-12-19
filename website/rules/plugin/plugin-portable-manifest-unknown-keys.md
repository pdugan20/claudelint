---
description: "A portable plugin.json has top-level keys its Agent Plugins version does not define"
---

# plugin-portable-manifest-unknown-keys

<RuleHeader description="A portable plugin.json has top-level keys its Agent Plugins version does not define" severity="warn" :fixable="false" :configurable="false" category="Plugin" />

<llm-only>

Severity: warn · Recommended: warn · Fixable: no · Configurable: no

</llm-only>

[Agent Plugins manifests](/validators/plugin) · Enabled in recommended · [All rules in this category](/rules/overview#plugin)

## Rule Details

The Agent Plugins specification has clients report unrecognized top-level properties in `plugin.json` and ignore them. This rule reports them while you edit. A key that a newer version defines, such as `displayName` in a 1.0.0 manifest, gets a note saying which version added it. Put client-specific settings under `extensions`, keyed by a reverse-domain namespace such as `com.openai`. Manifests that target a version newer than claudelint knows are not checked.

### Incorrect

A Codex setting at the top level

```json
{
  "$schema": "https://agent-plugins.org/schemas/1.1.0/plugin.schema.json",
  "name": "my-plugin",
  "interface": { "displayName": "My Plugin" }
}
```

### Correct

The Codex setting under its extension namespace

```json
{
  "$schema": "https://agent-plugins.org/schemas/1.1.0/plugin.schema.json",
  "name": "my-plugin",
  "extensions": {
    "com.openai": { "interface": { "displayName": "My Plugin" } }
  }
}
```

## How To Fix

Fix the spelling, move client-specific settings under `extensions`, or update `$schema` to the version that defines the key.

## Options

This rule does not have any configuration options.

## Configure this rule

To disable this rule, merge this [rule setting](/guide/configuration#rules) into your configuration. Keep your existing preset.

```json
{
  "extends": "claudelint:recommended",
  "rules": {
    "plugin-portable-manifest-unknown-keys": "off"
  }
}
```

## Related Rules

- [`plugin-portable-manifest-invalid`](/rules/plugin/plugin-portable-manifest-invalid)

## Further Reading

- [Agent Plugins specification](https://agent-plugins.org/specification)

## Resources

- [Rule Implementation](https://github.com/pdugan20/claudelint/blob/main/src/rules/plugin/plugin-portable-manifest-unknown-keys.ts)
- [Rule Tests](https://github.com/pdugan20/claudelint/blob/main/tests/rules/plugin/plugin-portable-manifest-unknown-keys.test.ts)

## Version

Available since: v0.14.0
