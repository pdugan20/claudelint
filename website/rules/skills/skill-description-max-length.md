---
description: "Skill description exceeds maximum character length"
---

# skill-description-max-length

<RuleHeader description="Skill description exceeds maximum character length" severity="warn" :fixable="false" :configurable="true" category="Skills" />

<llm-only>

Severity: warn · Recommended: off · Fixable: no · Configurable: yes

</llm-only>

[Skill files](/validators/skills) · Off in recommended

## Rule Details

A skill description longer than `maxLength` characters triggers a warning. The default is 1,024. This limit applies only to the `description` field in `SKILL.md` frontmatter. A shorter description is easier to scan in skill listings.

### Incorrect

Over the limit with `maxLength` set to 40

```markdown
---
name: release-check
description: Deploys the latest release to the staging environment after running tests.
---
```

### Correct

Within the limit with `maxLength` set to 40

```markdown
---
name: release-check
description: Deploys a release to staging.
---
```

## How To Fix

Shorten the `description` field to a concise summary. Move detailed information to the SKILL.md body or reference files.

## Options

Use these values in the rule’s `options` object. See [rule configuration](/guide/configuration#rules).

Default options:

```json
{
  "maxLength": 1024
}
```

Allow up to 2048 characters:

```json
{
  "maxLength": 2048
}
```

Enforce a strict 256-character limit:

```json
{
  "maxLength": 256
}
```

## When Not To Use It

Disable this rule if your skill requires a longer description for adequate trigger phrase coverage and you accept reduced readability in listings.

## Related Rules

- [`skill-description`](/rules/skills/skill-description)
- [`skill-description-quality`](/rules/skills/skill-description-quality)

## Resources

- [Rule Implementation](https://github.com/pdugan20/claudelint/blob/main/src/rules/skills/skill-description-max-length.ts)
- [Rule Tests](https://github.com/pdugan20/claudelint/blob/main/tests/rules/skills/skill-description-max-length.test.ts)

## Version

Available since: v0.3.0
