---
description: "The optional agent field in SKILL.md must be a string"
---

# skill-agent

<RuleHeader description="The optional agent field in SKILL.md must be a string" severity="error" :fixable="false" :configurable="false" category="Skills" />

<llm-only>

Severity: error · Recommended: error · Fixable: no · Configurable: no

</llm-only>

[Skill files](/validators/skills) · Enabled in recommended

## Rule Details

A skill can set `context: fork` to run in a separate subagent. The optional `agent` field selects which subagent to use. When supplied, it must be a string. A YAML list is invalid even if it contains only one name.

### Incorrect

A list of agents

```yaml
---
name: deploy
description: Deploys the application
context: fork
agent: [reviewer]
---
```

### Correct

Fork context with agent specified

```yaml
---
name: deploy
description: Deploys the app to production
context: fork
agent: deploy-agent
---
```

Forked skill using the default agent

```yaml
---
name: deploy
description: Deploys the app to production
context: fork
---
```

## How To Fix

Set `agent` to one subagent name or omit it to use the default.

## Related Rules

- [`skill-context`](/rules/skills/skill-context)

## Resources

- [Rule Implementation](https://github.com/pdugan20/claudelint/blob/main/src/rules/skills/skill-agent.ts)
- [Rule Tests](https://github.com/pdugan20/claudelint/blob/main/tests/rules/skills/skill-agent.test.ts)

## Version

Available since: v0.2.0
