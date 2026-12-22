---
description: "Hook event names must match events the agent supports"
---

# hooks-invalid-event

<RuleHeader description="Hook event names must match events the agent supports" severity="warn" :fixable="false" :configurable="false" category="Hooks" />

<llm-only>

Severity: warn · Recommended: warn · Fixable: no · Configurable: no

</llm-only>

[Hook definitions](/validators/hooks) · Enabled in recommended

## Rule Details

A misspelled event never triggers its hook.

**Claude Code** — Settings files use [Claude Code events](https://claudelint.com/api/schemas#hook-events), including `Interrupt` when an interruption ends the main turn.

**Codex** — Codex-only files use [Codex events](https://learn.chatgpt.com/docs/hooks#hooks).

A plugin with both manifests can use events supported by either agent in its shared `hooks/hooks.json`.

### Incorrect

Hook using a misspelled event name

```json
{
  "hooks": {
    "BeforeToolUse": [
      { "matcher": "*", "hooks": [{ "type": "command", "command": "./lint.sh" }] }
    ]
  }
}
```

### Correct

Hook using a valid event name

```json
{
  "hooks": {
    "PreToolUse": [
      { "matcher": "*", "hooks": [{ "type": "command", "command": "./lint.sh" }] }
    ]
  }
}
```

## How To Fix

Check spelling and capitalization against the event list for the agent that reads the file.

## Related Rules

- [`hooks-missing-script`](/rules/hooks/hooks-missing-script)

## Resources

- [Rule Implementation](https://github.com/pdugan20/claudelint/blob/main/src/rules/hooks/hooks-invalid-event.ts)
- [Rule Tests](https://github.com/pdugan20/claudelint/blob/main/tests/rules/hooks/hooks-invalid-event.test.ts)

## Version

Available since: v0.2.0
