---
description: "Long code blocks in SKILL.md should be moved to reference files"
---

# skill-body-long-code-block

<RuleHeader description="Long code blocks in SKILL.md should be moved to reference files" severity="warn" :fixable="false" :configurable="true" category="Skills" />

<llm-only>

Severity: warn · Recommended: off · Fixable: no · Configurable: yes

</llm-only>

[Skill files](/validators/skills) · Off in recommended

## Rule Details

The limit applies to lines inside each fenced code block in `SKILL.md`. A block longer than `maxLines` (40 by default) triggers a warning. The opening and closing fences do not count.

### Incorrect

Over the limit with `maxLines` set to 2

````markdown
---
name: release-check
description: Checks a release before publication
---

```bash
npm ci
npm test
npm run build
```
````

### Correct

Within the limit with `maxLines` set to 2

````markdown
---
name: release-check
description: Checks a release before publication
---

```bash
npm ci
npm test
```
````

Long code moved to a reference file

```markdown
---
name: setup
description: Sets up the development environment
---

## Usage

See [full setup script](references/setup.sh) for the complete configuration.
```

## How To Fix

Move the long code block into a file under the `references/` directory and link to it from the SKILL.md body. Keep only short, illustrative snippets inline.

## Options

Use these values in the rule’s `options` object. See [rule configuration](/guide/configuration#rules).

Default options:

```json
{
  "maxLines": 40
}
```

Allow up to 40 lines per code block:

```json
{
  "maxLines": 40
}
```

Enforce a strict 10-line limit:

```json
{
  "maxLines": 10
}
```

## When Not To Use It

Disable this rule if your skill requires inline code blocks that cannot be meaningfully extracted into separate reference files.

## Related Rules

- [`skill-body-too-long`](/rules/skills/skill-body-too-long)
- [`skill-body-word-count`](/rules/skills/skill-body-word-count)

## Resources

- [Rule Implementation](https://github.com/pdugan20/claudelint/blob/main/src/rules/skills/skill-body-long-code-block.ts)
- [Rule Tests](https://github.com/pdugan20/claudelint/blob/main/tests/rules/skills/skill-body-long-code-block.test.ts)

## Version

Available since: v0.2.0
