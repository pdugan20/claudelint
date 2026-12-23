---
description: "Permission rules must use valid Tool(pattern) syntax"
---

# settings-permission-invalid-rule

<RuleHeader description="Permission rules must use valid Tool(pattern) syntax" severity="error" :fixable="false" :configurable="false" category="Settings" />

<llm-only>

Severity: error · Recommended: error · Fixable: no · Configurable: no

[Claude Code Settings](/validators/settings)

</llm-only>

## Rule Details

This rule checks the syntax of permission rule strings in settings.json and settings.local.json. Each rule must be either a plain tool name like "Bash" or a tool name with a pattern like "Bash(npm run *)". It checks the outer delimiter and empty rule strings. Parentheses inside a specifier are literal. For an MCP tool, only a deny or ask rule can have parentheses. It must name one tool and a parameter, as in "mcp__github__create_pull_request(repo:acme*)", and needs Claude Code 2.1.352 or later. Incorrect syntax prevents the permission system from matching commands properly, which can lead to unexpected access behavior.

### Incorrect

Permission rule with unmatched parentheses

```json
{
  "permissions": {
    "allow": ["Bash(npm run build"]
  }
}
```

Empty permission rule string

```json
{
  "permissions": {
    "deny": [""]
  }
}
```

### Correct

Valid permission rules with proper syntax

```json
{
  "permissions": {
    "allow": ["Bash(npm run *)", "Read", "WebFetch(domain:example.com)"]
  }
}
```

## How To Fix

Ensure each permission rule uses the format "Tool" or "Tool(pattern)". Check for outer parentheses and non-empty values. Remove any trailing or leading whitespace.

## Related Rules

- [`settings-invalid-permission`](/rules/settings/settings-invalid-permission)

## Resources

- [Rule Implementation](https://github.com/pdugan20/claudelint/blob/main/src/rules/settings/settings-permission-invalid-rule.ts)
- [Rule Tests](https://github.com/pdugan20/claudelint/blob/main/tests/rules/settings/settings-permission-invalid-rule.test.ts)

## Version

Available since: v0.2.0
