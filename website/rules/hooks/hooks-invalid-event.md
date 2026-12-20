---
description: "Hook events must be valid event names"
---

# hooks-invalid-event

<RuleHeader description="Hook events must be valid event names" severity="warn" :fixable="false" :configurable="false" category="Hooks" />

<llm-only>

Severity: warn · Recommended: warn · Fixable: no · Configurable: no

</llm-only>

[Hook definitions](/validators/hooks) · Enabled in recommended · [All rules in this category](/rules/overview#hooks)

## Rule Details

This rule validates that the keys in the hooks object of `hooks/hooks.json`, `.claude/settings.json`, and `.claude/settings.local.json` correspond to recognized hook events. Files only Codex reads, `.codex/hooks.json`, the inline `[hooks]` tables in `.codex/config.toml` and the hooks a Codex plugin bundles, are checked against Codex's events: SessionStart, SessionEnd, SubagentStart, PreToolUse, PermissionRequest, PostToolUse, PreModelRequest, PostModelRequest, PreCompact, PostCompact, UserPromptSubmit, SubagentStop, Stop and Interrupt. A plugin that ships both a Claude Code and a Codex manifest shares hooks/hooks.json, so an event either agent runs is accepted there. Claude Code also supports Interrupt when an interruption ends the main turn. See the [Claude Code event list](https://claudelint.com/api/schemas#hook-events).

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

Check the event spelling and capitalization against the event list for the agent that reads this file.

## Options

This rule does not have any configuration options.

## Configure this rule

To disable this rule, merge this [rule setting](/guide/configuration#rules) into your configuration. Keep your existing preset.

```json
{
  "extends": "claudelint:recommended",
  "rules": {
    "hooks-invalid-event": "off"
  }
}
```

## Related Rules

- [`hooks-missing-script`](/rules/hooks/hooks-missing-script)

## Resources

- [Rule Implementation](https://github.com/pdugan20/claudelint/blob/main/src/rules/hooks/hooks-invalid-event.ts)
- [Rule Tests](https://github.com/pdugan20/claudelint/blob/main/tests/rules/hooks/hooks-invalid-event.test.ts)

## Version

Available since: v0.2.0
