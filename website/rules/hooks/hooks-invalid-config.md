---
description: "Hook configuration must be valid"
---

# hooks-invalid-config

<RuleHeader description="Hook configuration must be valid" severity="error" :fixable="false" :configurable="false" category="Hooks" />

<llm-only>

Severity: error · Recommended: error · Fixable: no · Configurable: no

</llm-only>

[Hook definitions](/validators/hooks) · Enabled in recommended · [All rules in this category](/rules/overview#hooks)

## Rule Details

This rule validates the structure of hook definitions inside settings files. It checks that each hook handler has a recognized type, includes the required field for its type, does not specify multiple handler fields simultaneously, and has a valid timeout value if one is provided. Both prompt and agent hooks use the `prompt` field. Malformed hook configurations will cause runtime errors when Claude Code attempts to execute them. Files only Codex reads, `.codex/hooks.json`, the inline `[hooks]` tables in `.codex/config.toml` and the hooks a Codex plugin bundles, are checked against Codex's hook format instead: each event holds a list of matcher groups, handlers are `command` (with `command`) or `mcp_tool` (with `server` and `tool`), `prompt` and `agent` handlers are reported because Codex skips them, timeouts are positive seconds, `SessionEnd` and `Interrupt` command hooks allow at most 3 seconds, and `SessionEnd` has no `mcp_tool` hooks.

### Incorrect

Hook with invalid type

```json
{
  "hooks": {
    "PreToolUse": [{
      "matcher": "*",
      "hooks": [{
        "type": "invalid",
        "command": "echo hello"
      }]
    }]
  }
}
```

Hook missing required command field

```json
{
  "hooks": {
    "PreToolUse": [{
      "matcher": "*",
      "hooks": [{
        "type": "command"
      }]
    }]
  }
}
```

Hook with multiple handler fields

```json
{
  "hooks": {
    "PreToolUse": [{
      "matcher": "*",
      "hooks": [{
        "type": "command",
        "command": "echo hello",
        "prompt": "also do this"
      }]
    }]
  }
}
```

### Correct

Valid command hook

```json
{
  "hooks": {
    "PreToolUse": [{
      "matcher": "Bash",
      "hooks": [{
        "type": "command",
        "command": "echo Pre-tool check"
      }]
    }]
  }
}
```

Valid prompt hook with timeout

```json
{
  "hooks": {
    "PostToolUse": [{
      "matcher": "Write",
      "hooks": [{
        "type": "prompt",
        "prompt": "Review the written file",
        "timeout": 30000
      }]
    }]
  }
}
```

## How To Fix

Ensure each hook has a valid `type` (command, http, prompt, or agent) and includes the corresponding handler field. Remove any extra handler fields so only one is present. If a timeout is specified, ensure it is a positive number.

## Options

This rule does not have any configuration options.

## Configure this rule

To disable this rule, merge this [rule setting](/guide/configuration#rules) into your configuration. Keep your existing preset.

```json
{
  "extends": "claudelint:recommended",
  "rules": {
    "hooks-invalid-config": "off"
  }
}
```

## Related Rules

- [`agent-hooks-invalid-schema`](/rules/agents/agent-hooks-invalid-schema)
- [`agent-hooks`](/rules/agents/agent-hooks)

## Resources

- [Rule Implementation](https://github.com/pdugan20/claudelint/blob/main/src/rules/hooks/hooks-invalid-config.ts)
- [Rule Tests](https://github.com/pdugan20/claudelint/blob/main/tests/rules/hooks/hooks-invalid-config.test.ts)

## Version

Available since: v0.2.0
