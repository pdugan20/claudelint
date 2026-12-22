---
description: "Skill tags must be an array of strings"
---

# skill-tags

<RuleHeader description="Skill tags must be an array of strings" severity="error" :fixable="false" :configurable="false" category="Skills" />

<llm-only>

Severity: error · Recommended: error · Fixable: no · Configurable: no

</llm-only>

[Skill files](/validators/skills) · Enabled in recommended

## Rule Details

The optional `tags` field in `SKILL.md` groups related skills. It accepts a YAML list of strings. A comma-separated string is a single value, and unquoted tags like `true` or `123` become booleans or numbers in YAML.

### Incorrect

Tags as a single string instead of an array

```yaml
---
name: deploy-app
tags: deployment
---
```

Tags array containing non-string values

```yaml
---
name: deploy-app
tags:
  - deployment
  - 123
---
```

### Correct

Valid tags array

```yaml
---
name: deploy-app
tags:
  - deployment
  - ci-cd
  - production
---
```

No tags field (tags are optional)

```yaml
---
name: deploy-app
description: Deploys the application
---
```

## How To Fix

Use a list such as `tags: [deployment, testing]`. Quote any tag that YAML would read as a number or boolean.

## Related Rules

- [`skill-name`](/rules/skills/skill-name)
- [`skill-description`](/rules/skills/skill-description)

## Resources

- [Rule Implementation](https://github.com/pdugan20/claudelint/blob/main/src/rules/skills/skill-tags.ts)
- [Rule Tests](https://github.com/pdugan20/claudelint/blob/main/tests/rules/skills/skill-tags.test.ts)

## Version

Available since: v0.2.0
