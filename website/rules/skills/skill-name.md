---
description: "Skill names allow up to 64 lowercase letters, digits and hyphens"
---

# skill-name

<RuleHeader description="Skill names allow up to 64 lowercase letters, digits and hyphens" severity="error" :fixable="false" :configurable="false" category="Skills" />

<llm-only>

Severity: error · Recommended: error · Fixable: no · Configurable: no

</llm-only>

[Skill files](/validators/skills) · Enabled in recommended

## Rule Details

The `name` field in `SKILL.md` accepts lowercase letters, digits and hyphens, up to 64 characters. Spaces, underscores and XML tags are invalid. The reserved words `claude` and `anthropic` are also rejected when they appear inside a longer name.

### Incorrect

Name with uppercase letters and a space

```yaml
---
name: My-Skill
---
```

Name exceeding 64 characters

```yaml
---
name: this-is-an-extremely-long-skill-name-that-exceeds-the-sixty-four-character-limit
---
```

### Correct

Valid lowercase hyphenated name

```yaml
---
name: deploy-to-staging
---
```

Name with a digit

```yaml
---
name: lint-v2
---
```

## How To Fix

Replace spaces with hyphens, lowercase the name and remove reserved words. Keep the result within 64 characters.

## Related Rules

- [`skill-name-directory-mismatch`](/rules/skills/skill-name-directory-mismatch)
- [`skill-description`](/rules/skills/skill-description)

## Resources

- [Rule Implementation](https://github.com/pdugan20/claudelint/blob/main/src/rules/skills/skill-name.ts)
- [Rule Tests](https://github.com/pdugan20/claudelint/blob/main/tests/rules/skills/skill-name.test.ts)

## Version

Available since: v0.2.0
