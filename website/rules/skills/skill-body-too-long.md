---
description: "SKILL.md body exceeds the configured line limit"
---

# skill-body-too-long

<RuleHeader description="SKILL.md body exceeds the configured line limit" severity="warn" :fixable="false" :configurable="true" category="Skills" />

<llm-only>

Severity: warn · Recommended: off · Fixable: no · Configurable: yes

</llm-only>

[Skill files](/validators/skills) · Off in recommended

## Rule Details

The line count starts after the YAML frontmatter in `SKILL.md`. claudelint warns when the body exceeds `maxLines`, which defaults to 500. Moving detailed reference material to linked files keeps the instructions easier to scan.

### Incorrect

Over the limit with `maxLines` set to 4

```markdown
---
name: release-check
description: Checks a release before publication
---

Check the release branch.
Run the tests.
Build the package.
Review the output.
Publish the package.
Record the version.
```

### Correct

Within the limit with `maxLines` set to 4

```markdown
---
name: release-check
description: Checks a release before publication
---

Run the release checklist.
```

## How To Fix

Move detailed documentation, long code examples, and reference material into separate files under a `references/` directory. Link to these files from your SKILL.md so the AI model can load them on demand.

## Options

Use these values in the rule’s `options` object. See [rule configuration](/guide/configuration#rules).

Default options:

```json
{
  "maxLines": 500
}
```

Allow up to 800 lines in the body:

```json
{
  "maxLines": 800
}
```

Enforce a stricter 300-line limit:

```json
{
  "maxLines": 300
}
```

## When Not To Use It

Disable this rule if your skill genuinely requires a large inline body and splitting into reference files would harm usability.

## Related Rules

- [`skill-body-word-count`](/rules/skills/skill-body-word-count)

## Resources

- [Rule Implementation](https://github.com/pdugan20/claudelint/blob/main/src/rules/skills/skill-body-too-long.ts)
- [Rule Tests](https://github.com/pdugan20/claudelint/blob/main/tests/rules/skills/skill-body-too-long.test.ts)

## Version

Available since: v0.2.0
