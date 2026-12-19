---
description: "The plugin settings key is no longer documented by Claude Code"
---

# plugin-settings-deprecated

<RuleHeader description="The plugin settings key is no longer documented by Claude Code" severity="warn" :fixable="false" :configurable="false" category="Plugin" />

<llm-only>

Severity: warn · Recommended: warn · Fixable: no · Configurable: no

</llm-only>

[Claude Code plugin files](/validators/plugin) · Enabled in recommended · [All rules in this category](/rules/overview#plugin)

## Rule Details

The plugin `settings` key applied `agent` and `subagentStatusLine` defaults while the plugin was enabled. The Claude Code plugin manifest reference no longer documents it. This rule warns when `settings` appears at the top level of `plugin.json` or in a plugin entry of `marketplace.json`. A `settings` object inside an inline LSP server configuration is a different, documented field and is not flagged.

### Incorrect

Plugin manifest that still sets plugin defaults

```json
{
  "name": "my-plugin",
  "settings": {
    "agent": "reviewer"
  }
}
```

### Correct

Plugin manifest without the settings key

```json
{
  "name": "my-plugin",
  "agents": "./agents"
}
```

## How To Fix

Remove the `settings` key from plugin.json, or from the plugin entry in marketplace.json.

## Options

This rule does not have any configuration options.

## When Not To Use It

Disable this rule when the plugin must keep working with older Claude Code versions that still read the plugin settings key.

## Configure this rule

To disable this rule, merge this [rule setting](/guide/configuration#rules) into your configuration. Keep your existing preset.

```json
{
  "extends": "claudelint:recommended",
  "rules": {
    "plugin-settings-deprecated": "off"
  }
}
```

## Related Rules

- [`settings-subagent-status-line-deprecated`](/rules/settings/settings-subagent-status-line-deprecated)
- [`plugin-commands-deprecated`](/rules/plugin/plugin-commands-deprecated)

## Resources

- [Rule Implementation](https://github.com/pdugan20/claudelint/blob/main/src/rules/plugin/plugin-settings-deprecated.ts)
- [Rule Tests](https://github.com/pdugan20/claudelint/blob/main/tests/rules/plugin/plugin-settings-deprecated.test.ts)

## Version

Available since: v0.11.0
