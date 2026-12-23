---
description: "Skill names a script or project file that does not exist"
---

# skill-command-path-not-found

<RuleHeader description="Skill names a script or project file that does not exist" severity="warn" :fixable="false" :configurable="true" category="Skills" />

<llm-only>

Severity: warn · Recommended: off · Fixable: no · Configurable: yes

[Skill files](/validators/skills)

</llm-only>

## Rule Details

claudelint reads inline code and shell blocks in SKILL.md and the Markdown files beside it. It looks for each path from the skill folder and from the project root.

A path outside a command is checked only when its first folder exists. Placeholders such as my-file.ts, build output and commands after cd are skipped. Only skills in .agents/skills and .claude/skills are checked.

### Incorrect

The script was deleted

````markdown
---
name: release-check
description: Checks a release before publication
---

```bash
node scripts/check-relase.mjs
```
````

### Correct

The script exists

````markdown
---
name: release-check
description: Checks a release before publication
---

```bash
node scripts/check-release.mjs
```
````

## How To Fix

Correct the path, or remove the step if the file is gone. List a file that is created at run time in ignorePaths.

## Options

Use these values in the rule’s `options` object. See [rule configuration](/guide/configuration#rules).

Default options:

```json
{
  "ignorePaths": []
}
```

Allow a local file and everything in a report folder:

```json
{
  "ignorePaths": [
    "config/local.json",
    "reports/"
  ]
}
```

## When Not To Use It

Disable this rule for a project skill that also runs in other repositories and names their files.

## Related Rules

- [`skill-npm-script-not-found`](/rules/skills/skill-npm-script-not-found)
- [`skill-referenced-file-not-found`](/rules/skills/skill-referenced-file-not-found)

## Resources

- [Rule Implementation](https://github.com/pdugan20/claudelint/blob/main/src/rules/skills/skill-command-path-not-found.ts)
- [Rule Tests](https://github.com/pdugan20/claudelint/blob/main/tests/rules/skills/skill-command-path-not-found.test.ts)

## Version

Available since: v1.1.0
