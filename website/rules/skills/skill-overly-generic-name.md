---
description: "Skill names should identify a specific task or target"
---

# skill-overly-generic-name

<RuleHeader description="Skill names should identify a specific task or target" severity="warn" :fixable="false" :configurable="false" category="Skills" />

<llm-only>

Severity: warn · Recommended: warn · Fixable: no · Configurable: no

</llm-only>

[Skill files](/validators/skills) · Enabled in recommended

## Rule Details

A name such as `deploy` gives little indication of what the skill deploys. claudelint flags single verbs from its generic verb list and names made entirely of generic terms, such as `helper-utils`. Adding a target or task makes the name easier to recognize.

### Incorrect

Single-word generic verb

```yaml
---
name: deploy
description: Deploys the application
---
```

Name composed only of generic keywords

```yaml
---
name: helper-utils
description: Helper utilities
---
```

### Correct

Descriptive name indicating what is deployed

```yaml
---
name: deploy-staging
description: Deploys the application to staging
---
```

Specific name with context

```yaml
---
name: format-sql
description: Formats SQL query files
---
```

## How To Fix

Name the target or task. For example, rename `deploy` to `deploy-staging` or `utils` to `string-utils`.

## Related Rules

- [`skill-name`](/rules/skills/skill-name)
- [`skill-name-directory-mismatch`](/rules/skills/skill-name-directory-mismatch)
- [`skill-description-quality`](/rules/skills/skill-description-quality)

## Further Reading

- [Skill authoring best practices (Anthropic)](https://platform.claude.com/docs/en/agents-and-tools/agent-skills/best-practices)

## Resources

- [Rule Implementation](https://github.com/pdugan20/claudelint/blob/main/src/rules/skills/skill-overly-generic-name.ts)
- [Rule Tests](https://github.com/pdugan20/claudelint/blob/main/tests/rules/skills/skill-overly-generic-name.test.ts)

## Version

Available since: v0.2.0
