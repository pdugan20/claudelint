---
description: "subagentStatusLine is no longer a documented Claude Code setting"
---

# settings-subagent-status-line-deprecated

<RuleHeader description="subagentStatusLine is no longer a documented Claude Code setting" severity="warn" :fixable="false" :configurable="false" category="Settings" />

<llm-only>

Severity: warn · Recommended: warn · Fixable: no · Configurable: no

</llm-only>

[Claude Code Settings](/validators/settings) · Enabled in recommended · [All rules in this category](/rules/overview#settings)

## Rule Details

The `subagentStatusLine` setting rewrote rows in the subagent task display with a custom command. The Claude Code settings reference and status line page no longer document it. This rule checks `settings.json` and `settings.local.json` and warns when the key is still present.

### Incorrect

Settings that still configure a subagent status line

```json
{
  "subagentStatusLine": {
    "type": "command",
    "command": "~/.claude/subagent-status.sh"
  }
}
```

### Correct

Settings that configure only the main status line

```json
{
  "statusLine": {
    "type": "command",
    "command": "~/.claude/statusline.sh"
  }
}
```

## How To Fix

Remove the `subagentStatusLine` key from the settings file.

## Options

This rule does not have any configuration options.

## When Not To Use It

Disable this rule when the settings file must keep working with older Claude Code versions that still read `subagentStatusLine`.

## Configure this rule

To disable this rule, merge this [rule setting](/guide/configuration#rules) into your configuration. Keep your existing preset.

```json
{
  "extends": "claudelint:recommended",
  "rules": {
    "settings-subagent-status-line-deprecated": "off"
  }
}
```

## Related Rules

- [`plugin-settings-deprecated`](/rules/plugin/plugin-settings-deprecated)

## Resources

- [Rule Implementation](https://github.com/pdugan20/claudelint/blob/main/src/rules/settings/settings-subagent-status-line-deprecated.ts)
- [Rule Tests](https://github.com/pdugan20/claudelint/blob/main/tests/rules/settings/settings-subagent-status-line-deprecated.test.ts)

## Version

Available since: v0.11.0
