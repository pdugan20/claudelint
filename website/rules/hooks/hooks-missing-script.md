---
description: "Hook scripts must reference existing files"
---

# hooks-missing-script

<RuleHeader description="Hook scripts must reference existing files" severity="error" :fixable="false" :configurable="false" category="Hooks" />

<llm-only>

Severity: error · Recommended: error · Fixable: no · Configurable: no

</llm-only>

[Hook definitions](/validators/hooks) · Enabled in recommended

## Rule Details

**Claude Code** — claudelint checks standalone `./` and `../` paths from the project root for project settings, or the configuration directory elsewhere. It skips shell expressions, absolute paths and commands on `PATH`.

**Codex** — Relative paths depend on the session folder. claudelint checks the first path rooted at `${PLUGIN_ROOT}` or `${CLAUDE_PLUGIN_ROOT}` in plugins, or `$(git rev-parse --show-toplevel)` in projects, before any redirection, pipe or command separator.

### Incorrect

Claude Code hook with a missing relative script

```json
{
  "hooks": {
    "PreToolUse": [
      {
        "matcher": "*",
        "hooks": [{ "type": "command", "command": "./scripts/missing.sh" }]
      }
    ]
  }
}
```

### Correct

Claude Code hook with an existing relative script

```json
{
  "hooks": {
    "PreToolUse": [
      {
        "matcher": "*",
        "hooks": [{ "type": "command", "command": "./scripts/lint.sh" }]
      }
    ]
  }
}
```

## How To Fix

Check the script path from the applicable directory. Update the command or create the missing script.

## Related Rules

- [`hooks-invalid-event`](/rules/hooks/hooks-invalid-event)

## Resources

- [Rule Implementation](https://github.com/pdugan20/claudelint/blob/main/src/rules/hooks/hooks-missing-script.ts)
- [Rule Tests](https://github.com/pdugan20/claudelint/blob/main/tests/rules/hooks/hooks-missing-script.test.ts)

## Version

Available since: v0.2.0
