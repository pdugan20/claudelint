---
description: Use npm scripts to check project files, preview lint fixes or format files.
---

# npm scripts

When `init` adds npm scripts, it preserves existing entries with the same names. Check your `package.json` before running a script that can change files.

## Basic setup

These are the scripts initialization offers.

```json
{
  "scripts": {
    "lint:claude": "claudelint check-all",
    "lint:claude:fix": "claudelint format --fix"
  }
}
```

Run `npm run lint:claude` for a report. Despite the name, the generated `lint:claude:fix` script runs the **formatter**. Use `npx claudelint format --check` to check formatting without writes.

## Apply lint fixes

For [rule-specific fixes](/guide/auto-fix), add distinct scripts to the same `scripts` object.

```json
{
  "lint:preview": "claudelint check-all --fix-dry-run",
  "lint:apply": "claudelint check-all --fix"
}
```

Run `npm run lint:preview` and review the diff. Use `npm run lint:apply` to write the fixes, then run `npm run lint:claude` again.

## With other linters

If your project has a `lint` script, keep it and add a separate command for the combined check. The second check runs only if the first one passes.

```json
{
  "scripts": {
    "lint:claude": "claudelint check-all",
    "lint:all": "npm run lint && npm run lint:claude"
  }
}
```

Run `npm run lint:all` locally or in CI. Use `npm run lint:claude` to rerun just the project file checks.

## Pre-publish validation

To check files before publishing an npm package, add `"prepublishOnly": "npm run lint:claude"` to `scripts`. If the project already has a [prepublishOnly script](https://docs.npmjs.com/cli/v11/using-npm/scripts/#life-cycle-scripts), append `&& npm run lint:claude` to it. Test the lint command on its own without publishing.
