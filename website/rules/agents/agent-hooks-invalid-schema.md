---
description: "Deprecated. Use agent-hooks to validate hooks in agent frontmatter."
---

# agent-hooks-invalid-schema

<RuleHeader description="Deprecated. Use agent-hooks to validate hooks in agent frontmatter." severity="off" :fixable="false" :configurable="false" category="Agents" />

<llm-only>

Severity: off · Recommended: off · Fixable: no · Configurable: no

</llm-only>

[Claude Code subagents](/validators/agents) · Off in recommended

## Rule Details

Agent hooks live in Markdown frontmatter. The `agent-hooks` rule checks event names, matcher groups and handler fields together. This legacy ID never ran an independent check. The ID remains available until v2.

## How To Fix

Remove `agent-hooks-invalid-schema` from your configuration. To customize hook validation, set the severity of `agent-hooks`. Keep any existing `agent-hooks` setting.

## Related Rules

- [`agent-hooks`](/rules/agents/agent-hooks)

## Resources

- [Rule Implementation](https://github.com/pdugan20/claudelint/blob/main/src/rules/agents/agent-hooks-invalid-schema.ts)
- [Rule Tests](https://github.com/pdugan20/claudelint/blob/main/tests/rules/agents/agent-hooks-invalid-schema.test.ts)

## Version

Available since: v0.2.0
