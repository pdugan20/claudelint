---
description: "PreSkillShellCommand hooks must be command, http, or mcp_tool hooks"
---

# hooks-pre-skill-shell-command-unsupported-type

<RuleHeader description="PreSkillShellCommand hooks must be command, http, or mcp_tool hooks" severity="error" :fixable="false" :configurable="false" category="Hooks" />

<llm-only>

Severity: error · Recommended: error · Fixable: no · Configurable: no

</llm-only>

[Hook definitions](/validators/hooks) · Enabled in recommended · [All rules in this category](/rules/overview#hooks)

## Rule Details

The `PreSkillShellCommand` event runs before each shell command a skill [injects while it loads](https://code.claude.com/docs/en/skills#inject-dynamic-context). Only `command`, `http`, and `mcp_tool` hooks can run on this event. This rule checks the hooks in `hooks/hooks.json`, `.claude/settings.json`, and `.claude/settings.local.json` and reports each `prompt` or `agent` handler under `PreSkillShellCommand`.

### Incorrect

A prompt hook on PreSkillShellCommand

```json
{
  "hooks": {
    "PreSkillShellCommand": [
      {
        "matcher": "Bash|PowerShell",
        "hooks": [{ "type": "prompt", "prompt": "Is this command safe?" }]
      }
    ]
  }
}
```

### Correct

A command hook that blocks the command when the hook fails

```json
{
  "hooks": {
    "PreSkillShellCommand": [
      {
        "matcher": "Bash|PowerShell",
        "hooks": [
          {
            "type": "command",
            "command": "${CLAUDE_PROJECT_DIR}/.claude/hooks/block-rm.sh",
            "args": [],
            "onFailure": "block"
          }
        ]
      }
    ]
  }
}
```

## How To Fix

Use a `command`, `http`, or `mcp_tool` hook for `PreSkillShellCommand`. To review commands with a model, run the prompt from a `command` hook script instead.

## Options

This rule does not have any configuration options.

## Configure this rule

To disable this rule, merge this [rule setting](/guide/configuration#rules) into your configuration. Keep your existing preset.

```json
{
  "extends": "claudelint:recommended",
  "rules": {
    "hooks-pre-skill-shell-command-unsupported-type": "off"
  }
}
```

## Related Rules

- [`hooks-invalid-event`](/rules/hooks/hooks-invalid-event)
- [`hooks-invalid-config`](/rules/hooks/hooks-invalid-config)

## Resources

- [Rule Implementation](https://github.com/pdugan20/claudelint/blob/main/src/rules/hooks/hooks-pre-skill-shell-command-unsupported-type.ts)
- [Rule Tests](https://github.com/pdugan20/claudelint/blob/main/tests/rules/hooks/hooks-pre-skill-shell-command-unsupported-type.test.ts)

## Version

Available since: v0.12.0
