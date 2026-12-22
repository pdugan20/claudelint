---
description: "Referenced npm or pnpm script is missing from the nearest package.json"
---

# claude-md-npm-script-not-found

<RuleHeader description="Referenced npm or pnpm script is missing from the nearest package.json" severity="error" :fixable="false" :configurable="false" category="CLAUDE.md" />

<llm-only>

Severity: error · Recommended: error · Fixable: no · Configurable: no

</llm-only>

[Project instructions](/validators/claude-md) · Enabled in recommended

## Rule Details

claudelint checks `npm run` and `pnpm run` commands against the `scripts` object in the nearest `package.json`. Common flags before the script name are allowed.

Commands that select another directory or workspace, run recursively, use `--if-present` or compute the script name dynamically are skipped.

### Incorrect

Referencing a script that does not exist in package.json

````markdown
# Testing

Run the tests:

```bash
npm run tets
```
````

### Correct

Referencing a script that exists in package.json

````markdown
# Testing

Run the tests:

```bash
npm run test
```
````

## How To Fix

Match the command to a script in the nearest `package.json`. Update a renamed script or add the missing entry to `scripts`.

## When Not To Use It

Disable this rule if your CLAUDE.md references scripts from a different package.json than the nearest one (e.g., in a monorepo where CLAUDE.md is at the root but scripts are in a sub-package).

## Related Rules

- [`claude-md-file-reference-invalid`](/rules/claude-md/claude-md-file-reference-invalid)

## Resources

- [Rule Implementation](https://github.com/pdugan20/claudelint/blob/main/src/rules/claude-md/claude-md-npm-script-not-found.ts)
- [Rule Tests](https://github.com/pdugan20/claudelint/blob/main/tests/rules/claude-md/claude-md-npm-script-not-found.test.ts)

## Version

Available since: v0.2.0
