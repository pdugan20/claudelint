---
description: "SKILL.md body exceeds recommended word count"
---

# skill-body-word-count

<RuleHeader description="SKILL.md body exceeds recommended word count" severity="warn" :fixable="false" :configurable="true" category="Skills" />

<llm-only>

Severity: warn · Recommended: off · Fixable: no · Configurable: yes

</llm-only>

[Skill files](/validators/skills) · Off in recommended

## Rule Details

The word count covers the body of `SKILL.md` and excludes YAML frontmatter. More than `maxWords` words (5,000 by default) trigger a warning. Short instructions leave more space for the files the skill needs to read.

### Incorrect

Over the limit with `maxWords` set to 8

```markdown
---
name: release-check
description: Checks a release before publication
---

Run the complete test suite before building the release package.
```

### Correct

Within the limit with `maxWords` set to 8

```markdown
---
name: release-check
description: Checks a release before publication
---

Test the project before building the package.
```

## How To Fix

Extract verbose sections, long examples, and reference material into separate files under a `references/` directory. Keep the SKILL.md body focused on essential instructions and link to the extracted files.

## Options

Use these values in the rule’s `options` object. See [rule configuration](/guide/configuration#rules).

Default options:

```json
{
  "maxWords": 5000
}
```

Allow up to 8,000 words in the body:

```json
{
  "maxWords": 8000
}
```

Enforce a stricter 3,000-word limit:

```json
{
  "maxWords": 3000
}
```

## When Not To Use It

Disable this rule if your skill requires extensive inline documentation and splitting into reference files would reduce clarity or usability.

## Related Rules

- [`skill-body-too-long`](/rules/skills/skill-body-too-long)

## Resources

- [Rule Implementation](https://github.com/pdugan20/claudelint/blob/main/src/rules/skills/skill-body-word-count.ts)
- [Rule Tests](https://github.com/pdugan20/claudelint/blob/main/tests/rules/skills/skill-body-word-count.test.ts)

## Version

Available since: v0.3.0
