---
description: "The optional context field accepts only \"fork\""
---

# skill-context

<RuleHeader description="The optional context field accepts only &quot;fork&quot;" severity="error" :fixable="false" :configurable="false" category="Skills" />

<llm-only>

Severity: error · Recommended: error · Fixable: no · Configurable: no

</llm-only>

[Skill files](/validators/skills) · Enabled in recommended

## Rule Details

The optional `context` field in `SKILL.md` accepts `fork`, which runs the skill in a separate subagent. A forked skill can name an `agent` or use the default. When `context` is absent, the skill runs in the current conversation.

### Incorrect

Invalid context value

```yaml
---
name: deploy
description: Deploys the application
context: background
---
```

Misspelled context value

```yaml
---
name: deploy
description: Deploys the application
context: forked
---
```

### Correct

Using fork context with agent

```yaml
---
name: deploy
description: Deploys the application
context: fork
agent: deploy-agent
---
```

No context field (runs inline by default)

```yaml
---
name: lint
description: Runs linting checks
---
```

## How To Fix

Use `context: fork` for a separate subagent or omit `context` to run inline.

## Related Rules

- [`skill-agent`](/rules/skills/skill-agent)

## Resources

- [Rule Implementation](https://github.com/pdugan20/claudelint/blob/main/src/rules/skills/skill-context.ts)
- [Rule Tests](https://github.com/pdugan20/claudelint/blob/main/tests/rules/skills/skill-context.test.ts)

## Version

Available since: v0.2.0
