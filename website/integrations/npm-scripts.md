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
