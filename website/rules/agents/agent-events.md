---
description: "Deprecated. Agent frontmatter has no events field."
---

# agent-events

<RuleHeader description="Deprecated. Agent frontmatter has no events field." severity="off" :fixable="false" :configurable="false" category="Agents" />

<llm-only>

Severity: off · Recommended: off · Fixable: no · Configurable: no

</llm-only>

[Claude Code subagents](/validators/agents) · Off in recommended

## Rule Details

Claude Code defines agent hooks under `hooks`. The agent schema has no `events` field, so this rule never checked event names or enforced a limit. The ID remains available until v2.

## How To Fix

Remove `agent-events` from your configuration. No replacement is required.

## Related Rules

- [`agent-hooks`](/rules/agents/agent-hooks)

## Resources

- [Rule Implementation](https://github.com/pdugan20/claudelint/blob/main/src/rules/agents/agent-events.ts)
- [Rule Tests](https://github.com/pdugan20/claudelint/blob/main/tests/rules/agents/agent-events.test.ts)

## Version

Available since: v0.2.0
