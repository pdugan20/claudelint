---
description: "Settings environment variables need valid names and nonblank values"
---

# settings-invalid-env-var

<RuleHeader description="Settings environment variables need valid names and nonblank values" severity="warn" :fixable="false" :configurable="false" category="Settings" />

<llm-only>

Severity: warn · Recommended: warn · Fixable: no · Configurable: no

</llm-only>

[Claude Code Settings](/validators/settings) · Enabled in recommended

## Rule Details

In `settings.json` and `settings.local.json`, `env` names must start with an uppercase letter or underscore. Later characters may also include digits. Blank values trigger a warning.

For names containing `secret`, `key`, `token` or `password`, literal values longer than ten characters can trigger a possible-secret warning.

### Incorrect

Lowercase env var name and empty value

```json
{
  "env": {
    "myApiUrl": "https://api.example.com",
    "EMPTY_VAR": ""
  }
}
```

Hardcoded secret value

```json
{
  "env": {
    "API_SECRET_KEY": "sk-abc123def456ghi789"
  }
}
```

### Correct

Proper env var naming with variable expansion for secrets

```json
{
  "env": {
    "API_URL": "https://api.example.com",
    "API_SECRET_KEY": "${CLAUDE_API_KEY}"
  }
}
```

## How To Fix

Use uppercase names with underscores and remove or fill blank entries. Reference sensitive values through an environment variable such as `${SYSTEM_ENV_VAR}`.

## Related Rules

- [`settings-file-path-not-found`](/rules/settings/settings-file-path-not-found)
- [`settings-permission-empty-pattern`](/rules/settings/settings-permission-empty-pattern)

## Resources

- [Rule Implementation](https://github.com/pdugan20/claudelint/blob/main/src/rules/settings/settings-invalid-env-var.ts)
- [Rule Tests](https://github.com/pdugan20/claudelint/blob/main/tests/rules/settings/settings-invalid-env-var.test.ts)

## Version

Available since: v0.2.0
