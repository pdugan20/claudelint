---
description: "The apiKeyHelper path must point to an existing file"
---

# settings-file-path-not-found

<RuleHeader description="The apiKeyHelper path must point to an existing file" severity="warn" :fixable="false" :configurable="false" category="Settings" />

<llm-only>

Severity: warn · Recommended: warn · Fixable: no · Configurable: no

</llm-only>

[Claude Code Settings](/validators/settings) · Enabled in recommended

## Rule Details

When `apiKeyHelper` in `settings.json` or `settings.local.json` is a plain path, it must point to an existing file. Relative paths in project settings resolve from the project root.

Shell commands, executables on `PATH`, variable expansions and paths starting with `~/` are skipped.

### Incorrect

Settings referencing a non-existent script

```json
{
  "apiKeyHelper": "/scripts/get-api-key.sh"
}
```

### Correct

Settings referencing existing files

```json
{
  "apiKeyHelper": "./scripts/get-api-key.sh"
}
```

Settings using variable expansion (skipped)

```json
{
  "apiKeyHelper": "${HOME}/.config/claude/api-key-helper.sh"
}
```

## How To Fix

Check the helper path from the project root. Correct the filename or restore the missing file.

## Related Rules

- [`settings-invalid-env-var`](/rules/settings/settings-invalid-env-var)
- [`settings-permission-empty-pattern`](/rules/settings/settings-permission-empty-pattern)

## Resources

- [Rule Implementation](https://github.com/pdugan20/claudelint/blob/main/src/rules/settings/settings-file-path-not-found.ts)
- [Rule Tests](https://github.com/pdugan20/claudelint/blob/main/tests/rules/settings/settings-file-path-not-found.test.ts)

## Version

Available since: v0.2.0
