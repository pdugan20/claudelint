---
description: "Permission rules must use valid tool names"
---

# settings-invalid-permission

<RuleHeader description="Permission rules must use valid tool names" severity="error" :fixable="false" :configurable="false" category="Settings" />

<llm-only>

Severity: error · Recommended: error · Fixable: no · Configurable: no

</llm-only>

[Claude Code Settings](/validators/settings) · Enabled in recommended

## Rule Details

In `settings.json` and `settings.local.json`, permission entries use Claude Code tool names, MCP references or `Cd` for `/cd`. A misspelled name can leave a permission ineffective.

`deny` and `ask` accept tool-name globs. In `allow`, a glob must identify a specific MCP server, as in `mcp__docs__*`.

### Incorrect

Permission referencing a non-existent tool name

```json
{
  "permissions": {
    "allow": ["Bassh(npm run build)"]
  }
}
```

### Correct

Permission using valid tool names

```json
{
  "permissions": {
    "allow": ["Bash(npm run build)", "Read", "mcp__myserver"]
  }
}
```

## How To Fix

Check spelling and capitalization against the [tool names reference](https://claudelint.com/api/schemas#tool-names). For an MCP server, prefix its name with `mcp__`.

## Related Rules

- [`settings-permission-invalid-rule`](/rules/settings/settings-permission-invalid-rule)

## Resources

- [Rule Implementation](https://github.com/pdugan20/claudelint/blob/main/src/rules/settings/settings-invalid-permission.ts)
- [Rule Tests](https://github.com/pdugan20/claudelint/blob/main/tests/rules/settings/settings-invalid-permission.test.ts)

## Version

Available since: v0.2.0
