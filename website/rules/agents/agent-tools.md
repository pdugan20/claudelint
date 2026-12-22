---
description: "The tools field accepts a string or a list of tool names"
---

# agent-tools

<RuleHeader description="The tools field accepts a string or a list of tool names" severity="error" :fixable="false" :configurable="false" category="Agents" />

<llm-only>

Severity: error · Recommended: error · Fixable: no · Configurable: no

</llm-only>

[Claude Code subagents](/validators/agents) · Enabled in recommended

## Rule Details

An agent’s `tools` field accepts a string of tool names or a YAML list of strings. You can also set `disallowedTools`. Claude Code removes excluded tools first, so a tool listed in both fields remains unavailable.

### Incorrect

A number in a tool list

```yaml
---
name: code-agent
description: Writes and edits code
tools: [Bash, 42]
---
```

### Correct

One allowed tool

```yaml
---
name: code-agent
description: Writes and edits code
tools: Bash
---
```

An allowlist with an explicit exclusion

```yaml
---
name: code-agent
description: Writes and edits code
tools:
  - Bash
  - Edit
disallowedTools:
  - Write
---
```

## How To Fix

Use a tool name, a comma-separated string or a YAML list of names. Remove any non-string entries.

## Related Rules

- [`agent-disallowed-tools`](/rules/agents/agent-disallowed-tools)

## Resources

- [Rule Implementation](https://github.com/pdugan20/claudelint/blob/main/src/rules/agents/agent-tools.ts)
- [Rule Tests](https://github.com/pdugan20/claudelint/blob/main/tests/rules/agents/agent-tools.test.ts)

## Version

Available since: v0.2.0
