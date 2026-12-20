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

Add to pre-commit hooks:

```bash
#!/bin/sh
node "${CLAUDE_PLUGIN_ROOT}/.claude-plugin/scripts/claudelint.js" check-all --warnings-as-errors
```
