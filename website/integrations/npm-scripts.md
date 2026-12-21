---
description: Add claudelint to your package.json scripts to lint Claude Code configuration alongside your existing npm workflow.
---

# npm Scripts

Add a check to the `scripts` in your `package.json`. Run `npm run lint:claude` for a report.

## Basic Setup

```json
{
  "scripts": {
    "lint:claude": "claudelint check-all",
    "lint:preview": "claudelint check-all --fix-dry-run",
    "lint:fix": "claudelint check-all --fix"
  }
}
```

Use `npm run lint:preview` to review fixes before applying them with `npm run lint:fix`. The `lint:claude:fix` script from `init` runs the formatter.

## With Other Linters

If you use ESLint and npm-run-all, combine both checks in one script.

```json
{
  "scripts": {
    "lint": "npm-run-all --parallel lint:ts lint:claude",
    "lint:ts": "eslint src --ext .ts",
    "lint:claude": "claudelint check-all"
  }
}
```

## Pre-publish Validation

```json
{
  "scripts": {
    "prepublishOnly": "npm run lint:claude"
  }
}
```
