---
description: "Relative plugin source path does not resolve to a valid plugin directory"
---

# plugin-marketplace-files-not-found

<RuleHeader description="Relative plugin source path does not resolve to a valid plugin directory" severity="warn" :fixable="false" :configurable="false" category="Plugin" />

<llm-only>

Severity: warn · Recommended: warn · Fixable: no · Configurable: no

</llm-only>

[Claude Code plugin files](/validators/plugin) · Enabled in recommended

## Rule Details

Relative plugin sources in `marketplace.json` resolve from the marketplace root, with `metadata.pluginRoot` prepended when present. Each directory must exist and normally contains `.claude-plugin/plugin.json`.

With `"strict": false`, the marketplace entry supplies the definition, so the directory can omit the manifest. External sources are skipped.

### Incorrect

Plugin source points to non-existent directory

```json
{
  "name": "my-marketplace",
  "owner": { "name": "Dev Team" },
  "plugins": [
    {
      "name": "my-plugin",
      "source": "./plugins/missing-plugin"
    }
  ]
}
```

### Correct

Plugin source points to valid plugin directory

```json
{
  "name": "my-marketplace",
  "owner": { "name": "Dev Team" },
  "plugins": [
    {
      "name": "my-plugin",
      "source": "./plugins/my-plugin"
    }
  ]
}
```

## How To Fix

Check the directory relative to the marketplace root and any `metadata.pluginRoot` prefix. Restore the missing manifest if the entry requires one.

## Related Rules

- [`plugin-invalid-marketplace-manifest`](/rules/plugin/plugin-invalid-marketplace-manifest)
- [`plugin-missing-file`](/rules/plugin/plugin-missing-file)

## Resources

- [Rule Implementation](https://github.com/pdugan20/claudelint/blob/main/src/rules/plugin/plugin-marketplace-files-not-found.ts)
- [Rule Tests](https://github.com/pdugan20/claudelint/blob/main/tests/rules/plugin/plugin-marketplace-files-not-found.test.ts)

## Version

Available since: v0.2.0
