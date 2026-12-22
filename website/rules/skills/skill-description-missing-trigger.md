---
description: "Skill descriptions should explain when to use the skill"
---

# skill-description-missing-trigger

<RuleHeader description="Skill descriptions should explain when to use the skill" severity="warn" :fixable="false" :configurable="false" category="Skills" />

<llm-only>

Severity: warn · Recommended: off · Fixable: no · Configurable: no

</llm-only>

[Skill files](/validators/skills) · Off in recommended

## Rule Details

A trigger phrase tells the model when to use a skill. claudelint looks for phrases such as “Use when”, “Use for” or “Use this” in the `description` field. A quoted phrase can also identify a request that should activate the skill.

### Incorrect

Description without any trigger phrases

```yaml
---
name: deploy
description: Deploys the application to production environments
---
```

### Correct

Description with "Use when" trigger phrase

```yaml
---
name: deploy
description: Deploys the application. Use when the user asks to ship or release code.
---
```

Description with quoted trigger phrases

```yaml
---
name: deploy
description: Deploys the application. Responds to "deploy", "ship", or "release" commands.
---
```

## How To Fix

Add a short sentence describing the request that should activate the skill, or quote the words users are likely to type.

## Related Rules

- [`skill-description`](/rules/skills/skill-description)
- [`skill-description-quality`](/rules/skills/skill-description-quality)

## Resources

- [Rule Implementation](https://github.com/pdugan20/claudelint/blob/main/src/rules/skills/skill-description-missing-trigger.ts)
- [Rule Tests](https://github.com/pdugan20/claudelint/blob/main/tests/rules/skills/skill-description-missing-trigger.test.ts)

## Version

Available since: v0.2.0
