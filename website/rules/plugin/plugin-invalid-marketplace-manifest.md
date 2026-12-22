---
description: "marketplace.json must conform to the marketplace schema"
---

# plugin-invalid-marketplace-manifest

<RuleHeader description="marketplace.json must conform to the marketplace schema" severity="error" :fixable="false" :configurable="false" category="Plugin" />

<llm-only>

Severity: error · Recommended: error · Fixable: no · Configurable: no

</llm-only>

[Claude Code plugin files](/validators/plugin) · Enabled in recommended

## Rule Details

A `marketplace.json` file needs valid JSON, a marketplace `name`, an `owner` object with a `name`, and a `plugins` array. Each plugin entry needs its own `name` and `source`. A missing field can prevent Claude Code from reading the marketplace.

### Incorrect

marketplace.json missing required owner field

```json
{
  "name": "my-marketplace",
  "plugins": []
}
```

Plugin entry missing required source field

```json
{
  "name": "my-marketplace",
  "owner": { "name": "Dev Team" },
  "plugins": [
    { "name": "my-plugin" }
  ]
}
```

### Correct

Valid marketplace.json with relative path source

```json
{
  "name": "my-marketplace",
  "owner": { "name": "Dev Team" },
  "plugins": [
    {
      "name": "my-plugin",
      "source": "./plugins/my-plugin",
      "description": "A useful plugin"
    }
  ]
}
```

Valid marketplace.json with GitHub source

```json
{
  "name": "my-marketplace",
  "owner": { "name": "Dev Team" },
  "plugins": [
    {
      "name": "my-plugin",
      "source": { "source": "github", "repo": "owner/repo" }
    }
  ]
}
```

## How To Fix

Correct the reported JSON or field error using the [marketplace file reference](https://code.claude.com/docs/en/plugins/marketplace-reference#marketplace-file).

## Related Rules

- [`plugin-marketplace-files-not-found`](/rules/plugin/plugin-marketplace-files-not-found)

## Resources

- [Rule Implementation](https://github.com/pdugan20/claudelint/blob/main/src/rules/plugin/plugin-invalid-marketplace-manifest.ts)
- [Rule Tests](https://github.com/pdugan20/claudelint/blob/main/tests/rules/plugin/plugin-invalid-marketplace-manifest.test.ts)

## Version

Available since: v0.2.0
