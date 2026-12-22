---
description: "Plugin manifests should include a nonblank description"
---

# plugin-description-required

<RuleHeader description="Plugin manifests should include a nonblank description" severity="warn" :fixable="false" :configurable="false" category="Plugin" />

<llm-only>

Severity: warn · Recommended: warn · Fixable: no · Configurable: no

</llm-only>

[Claude Code plugin files](/validators/plugin) · Enabled in recommended

## Rule Details

Claude Code can load a plugin without a description. claudelint recommends one so readers can tell what the plugin does before installing it. A missing `description`, a non-string value or a string containing only whitespace triggers a warning.

### Incorrect

Plugin with a missing description

```json
{
  "name": "my-plugin",
  "version": "1.0.0"
}
```

Plugin with a whitespace-only description

```json
{
  "name": "my-plugin",
  "version": "1.0.0",
  "description": "   "
}
```

### Correct

Plugin with a meaningful description

```json
{
  "name": "my-plugin",
  "version": "1.0.0",
  "description": "Provides code review skills for TypeScript projects"
}
```

## How To Fix

Add a short `description` to `plugin.json` that explains what the plugin provides.

## Related Rules

- [`plugin-invalid-version`](/rules/plugin/plugin-invalid-version)

## Resources

- [Rule Implementation](https://github.com/pdugan20/claudelint/blob/main/src/rules/plugin/plugin-description-required.ts)
- [Rule Tests](https://github.com/pdugan20/claudelint/blob/main/tests/rules/plugin/plugin-description-required.test.ts)

## Version

Available since: v0.2.0
