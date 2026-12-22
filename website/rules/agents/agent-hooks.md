---
description: "Agent hooks must be an object with event name keys"
---

# agent-hooks

<RuleHeader description="Agent hooks must be an object with event name keys" severity="error" :fixable="false" :configurable="false" category="Agents" />

<llm-only>

Severity: error · Recommended: error · Fixable: no · Configurable: no

</llm-only>

[Claude Code subagents](/validators/agents) · Enabled in recommended

## Rule Details

In agent frontmatter, `hooks` maps [event names](https://claudelint.com/api/schemas#hook-events) to lists of matcher groups. Each group contains its own `hooks` list of handlers. For example, a `PreToolUse` group can match `Bash` and run a command before the tool starts.

### Incorrect

Hooks defined as an array instead of an object

```yaml
---
name: build-agent
description: Runs build pipelines
hooks:
  - PreToolUse
  - PostToolUse
---
```

Hooks defined as a plain string

```yaml
---
name: build-agent
description: Runs build pipelines
hooks: PreToolUse
---
```

### Correct

Command nested inside a matcher group

```yaml
---
name: build-agent
description: Runs build pipelines
hooks:
  PreToolUse:
    - matcher: Bash
      hooks:
        - type: command
          command: echo "pre-check"
---
```

## How To Fix

Nest each handler under the matcher group’s `hooks` key. Give command handlers a `type` of `command` and a command to run.

## Related Rules

- [`agent-hooks-invalid-schema`](/rules/agents/agent-hooks-invalid-schema)
- [`hooks-invalid-event`](/rules/hooks/hooks-invalid-event)

## Resources

- [Rule Implementation](https://github.com/pdugan20/claudelint/blob/main/src/rules/agents/agent-hooks.ts)
- [Rule Tests](https://github.com/pdugan20/claudelint/blob/main/tests/rules/agents/agent-hooks.test.ts)

## Version

Available since: v0.2.0
