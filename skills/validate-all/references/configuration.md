# Configuration

Create a `.claudelintrc.json` file to customize validation:

```json
{
  "rules": {
    "claude-md-size": "warn",
    "claude-md-import-missing": "error"
  },
  "output": {
    "format": "stylish",
    "verbose": false
  }
}
```

See the [configuration guide](https://claudelint.com/guide/configuration) for all options.

## Ignoring Files

Create a `.claudelintignore` file to exclude files:

```text
# Test fixtures
fixtures/
**/*.test.md

# Generated files
**/*.generated.ts
```

## Integration

Add to package.json scripts:

```json
{
  "scripts": {
    "lint:claude": "claudelint check-all",
    "lint:claude:fix": "claudelint format --fix"
  }
}
```

For a standalone Git pre-commit hook, install `claude-code-lint` in the repository root.

```bash
#!/bin/sh
node ./node_modules/claude-code-lint/bin/claudelint check-all --warnings-as-errors
```
