---
description: "Agent names allow up to 64 lowercase letters, digits and hyphens"
---

# agent-name

<RuleHeader description="Agent names allow up to 64 lowercase letters, digits and hyphens" severity="error" :fixable="false" :configurable="false" category="Agents" />

<llm-only>

Severity: error · Recommended: error · Fixable: no · Configurable: no

</llm-only>

[Claude Code subagents](/validators/agents) · Enabled in recommended

## Rule Details

The `name` in agent frontmatter accepts lowercase letters, digits and hyphens, up to 64 characters. Uppercase letters, spaces, underscores and XML tags trigger an error. The separate `agent-name-filename-mismatch` rule checks whether the name matches the filename.

### Incorrect

Agent name with uppercase letters

```yaml
---
name: My-Agent
description: Handles code reviews
---
```

Agent name containing XML tags

```yaml
---
name: <agent>helper</agent>
description: Handles code reviews
---
```

### Correct

Agent name using lowercase and hyphens

```yaml
---
name: code-review-agent
description: Handles code reviews for pull requests
---
```

## How To Fix

Use lowercase letters, digits and hyphens. Shorten the name to 64 characters or fewer.

## Related Rules

- [`agent-description`](/rules/agents/agent-description)

## Resources

- [Rule Implementation](https://github.com/pdugan20/claudelint/blob/main/src/rules/agents/agent-name.ts)
- [Rule Tests](https://github.com/pdugan20/claudelint/blob/main/tests/rules/agents/agent-name.test.ts)

## Version

Available since: v0.2.0
