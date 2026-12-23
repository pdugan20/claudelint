---
description: "Skill names an npm or pnpm script missing from the nearest package.json"
---

# skill-npm-script-not-found

<RuleHeader description="Skill names an npm or pnpm script missing from the nearest package.json" severity="error" :fixable="false" :configurable="false" category="Skills" />

<llm-only>

Severity: error · Recommended: error · Fixable: no · Configurable: no

[Skill files](/validators/skills)

</llm-only>

## Rule Details

claudelint checks npm run and pnpm run commands in SKILL.md and the Markdown files beside it against the nearest package.json. Changelogs and evaluation folders are skipped.

Commands that select another directory or workspace, use --if-present or compute the script name are skipped too. Only skills in .agents/skills and .claude/skills are checked, because a distributed skill names other projects' scripts.

### Incorrect

The script does not exist in package.json

````markdown
---
name: release-check
description: Checks a release before publication
---

```bash
npm run relase:check
```
````

### Correct

The script exists in package.json

````markdown
---
name: release-check
description: Checks a release before publication
---

```bash
npm run release:check
```
````

## How To Fix

Match the command to a script in the nearest package.json. Remove the step if the script is gone.

## When Not To Use It

Disable this rule for a project skill that also runs in other repositories and names their scripts.

## Related Rules

- [`claude-md-npm-script-not-found`](/rules/claude-md/claude-md-npm-script-not-found)
- [`skill-command-path-not-found`](/rules/skills/skill-command-path-not-found)

## Resources

- [Rule Implementation](https://github.com/pdugan20/claudelint/blob/main/src/rules/skills/skill-npm-script-not-found.ts)
- [Rule Tests](https://github.com/pdugan20/claudelint/blob/main/tests/rules/skills/skill-npm-script-not-found.test.ts)

## Version

Available since: v1.1.0
