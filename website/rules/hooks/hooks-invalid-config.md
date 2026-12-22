---
description: "Hook handlers must match the format their agent supports"
---

# hooks-invalid-config

<RuleHeader description="Hook handlers must match the format their agent supports" severity="error" :fixable="false" :configurable="false" category="Hooks" />

<llm-only>

Severity: error · Recommended: error · Fixable: no · Configurable: no

</llm-only>

[Hook definitions](/validators/hooks) · Enabled in recommended

## Rule Details

Each event needs a list of matcher groups. Timeouts must be positive.

**Claude Code** — Use at most one of `command`, `url` or `prompt` per handler. Both `prompt` and `agent` hooks use `prompt`. Shared plugin files follow these checks.

**Codex** — Codex-only files support `command` and `mcp_tool`. Command hooks for `SessionEnd` and `Interrupt` allow at most three seconds. `SessionEnd` excludes `mcp_tool`.

### Incorrect

Claude Code command with a second handler field

```json
{
  "hooks": {
    "PreToolUse": [{
      "hooks": [{"type": "command", "command": "echo check", "prompt": "Review"}]
    }]
  }
}
```

Codex skips prompt handlers in `.codex/hooks.json`

```json
{
  "hooks": {
    "PreToolUse": [{
      "hooks": [{"type": "prompt", "prompt": "Review"}]
    }]
  }
}
```

### Correct

Claude Code command with a single handler field

```json
{
  "hooks": {
    "PreToolUse": [{
      "hooks": [{"type": "command", "command": "echo check"}]
    }]
  }
}
```

Codex command handler in `.codex/hooks.json`

```json
{
  "hooks": {
    "PreToolUse": [{
      "hooks": [{"type": "command", "command": "echo check"}]
    }]
  }
}
```

## How To Fix

Supply the fields for the handler type. Use `command` for a command hook, `url` for HTTP, and both `server` and `tool` for a Codex MCP hook.

## Related Rules

- [`agent-hooks-invalid-schema`](/rules/agents/agent-hooks-invalid-schema)
- [`agent-hooks`](/rules/agents/agent-hooks)

## Resources

- [Rule Implementation](https://github.com/pdugan20/claudelint/blob/main/src/rules/hooks/hooks-invalid-config.ts)
- [Rule Tests](https://github.com/pdugan20/claudelint/blob/main/tests/rules/hooks/hooks-invalid-config.test.ts)

## Version

Available since: v0.2.0
