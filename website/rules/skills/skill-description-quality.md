---
description: "Skill description should start with an action verb and include sufficient context"
---

# skill-description-quality

<RuleHeader description="Skill description should start with an action verb and include sufficient context" severity="warn" :fixable="false" :configurable="true" category="Skills" />

<llm-only>

Severity: warn · Recommended: off · Fixable: no · Configurable: yes

</llm-only>

[Skill files](/validators/skills) · Off in recommended · [All rules in this category](/rules/overview#skills)

## Rule Details

Good skill descriptions follow the pattern "[Action Verb] [what it does] [context/technology]". This rule performs two checks: (1) the description must not start with an article, pronoun, or filler word (e.g., "The", "This", "A", "Just"), and (2) the description must contain at least 6 words (configurable via `minWords`) to provide meaningful context.

### Incorrect

Description starting with an article

```yaml
---
name: deploy
description: The deployment pipeline for production
---
```

Description too brief (fewer than 6 words)

```yaml
---
name: deploy
description: Deploy the app
---
```

### Correct

Starts with action verb and has sufficient context

```yaml
---
name: deploy
description: Deploys the application to the staging environment
---
```

Third-person verb form with technology context

```yaml
---
name: lint
description: Validates TypeScript code against project style guidelines
---
```

## How To Fix

Rewrite the description to start with an imperative or third-person action verb (e.g., "Deploy", "Generate", "Validates") and include enough words to describe what the skill does and what technology or domain it targets.

## Options

Use these values in the rule’s `options` object. See [rule configuration](/guide/configuration#rules).

Default options:

```json
{
  "minWords": 6
}
```

Require longer descriptions:

```json
{
  "minWords": 8
}
```

Allow shorter descriptions:

```json
{
  "minWords": 4
}
```

## Configure this rule

To enable this rule, merge this [rule setting](/guide/configuration#rules) into your configuration. Keep your existing preset.

```json
{
  "extends": "claudelint:recommended",
  "rules": {
    "skill-description-quality": "warn"
  }
}
```

## Related Rules

- [`skill-description`](/rules/skills/skill-description)
- [`skill-description-missing-trigger`](/rules/skills/skill-description-missing-trigger)
- [`skill-description-max-length`](/rules/skills/skill-description-max-length)

## Resources

- [Rule Implementation](https://github.com/pdugan20/claudelint/blob/main/src/rules/skills/skill-description-quality.ts)
- [Rule Tests](https://github.com/pdugan20/claudelint/blob/main/tests/rules/skills/skill-description-quality.test.ts)

## Version

Available since: v0.2.0
