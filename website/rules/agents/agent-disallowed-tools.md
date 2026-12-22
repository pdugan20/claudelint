---
description: "The disallowedTools field accepts a string or a list of tool names"
---

# agent-disallowed-tools

<RuleHeader description="The disallowedTools field accepts a string or a list of tool names" severity="error" :fixable="false" :configurable="false" category="Agents" />

<llm-only>

Severity: error · Recommended: error · Fixable: no · Configurable: no

</llm-only>

[Claude Code subagents](/validators/agents) · Enabled in recommended

## Rule Details

Use `disallowedTools` in agent frontmatter to exclude tools. A single string, a comma-separated string and a YAML list of strings are valid. If `tools` is also present, exclusions apply first. A number or boolean in the list triggers a format error.

### Incorrect

disallowedTools with non-string entries

```yaml
---
name: safe-agent
description: Agent with tool restrictions
disallowedTools:
  - 123
  - true
---
```

### Correct

One excluded tool

```yaml
---
name: safe-agent
description: Agent with tool restrictions
disallowedTools: Bash
---
```

disallowedTools as a valid array of tool names

```yaml
---
name: safe-agent
description: Agent with tool restrictions
disallowedTools:
  - Bash
  - Write
---
```

## How To Fix

Write the excluded tool names as a string or list of strings. Remove entries that are numbers or booleans.

## Related Rules

- [`agent-tools`](/rules/agents/agent-tools)

## Resources

- [Rule Implementation](https://github.com/pdugan20/claudelint/blob/main/src/rules/agents/agent-disallowed-tools.ts)
- [Rule Tests](https://github.com/pdugan20/claudelint/blob/main/tests/rules/agents/agent-disallowed-tools.test.ts)

## Version

Available since: v0.2.0
