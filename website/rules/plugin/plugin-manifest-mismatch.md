---
description: "A plugin's manifests disagree on its name or version"
---

# plugin-manifest-mismatch

<RuleHeader description="A plugin's manifests disagree on its name or version" severity="error" :fixable="false" :configurable="false" category="Plugin" />

<llm-only>

Severity: error · Recommended: error · Fixable: no · Configurable: no

</llm-only>

[Claude Code, Codex and portable manifests](/validators/plugin) · Enabled in recommended

## Rule Details

The Claude Code and Codex manifests in a plugin must agree on `name` and `version`. A root `plugin.json` also counts when it declares an Agent Plugins `$schema`.

Checking one manifest compares it with its siblings. Missing fields and descriptions are ignored. The fix suggestion lists the conflicting values.

### Incorrect

`plugin.json` declares version 1.2.0

```json
{ "$schema": "https://agent-plugins.org/schemas/1.1.0/plugin.schema.json", "name": "notes", "version": "1.2.0" }
```

`.codex-plugin/plugin.json` still declares 1.1.0

```json
{ "name": "notes", "version": "1.1.0" }
```

### Correct

`plugin.json` declares version 1.2.0

```json
{ "$schema": "https://agent-plugins.org/schemas/1.1.0/plugin.schema.json", "name": "notes", "version": "1.2.0" }
```

`.codex-plugin/plugin.json` declares the same version

```json
{ "name": "notes", "version": "1.2.0" }
```

## How To Fix

Use the same name and version in each manifest that declares them. Update versions together in your release script.

## Related Rules

- [`plugin-portable-manifest-invalid`](/rules/plugin/plugin-portable-manifest-invalid)
- [`plugin-codex-manifest-invalid`](/rules/plugin/plugin-codex-manifest-invalid)

## Resources

- [Rule Implementation](https://github.com/pdugan20/claudelint/blob/main/src/rules/plugin/plugin-manifest-mismatch.ts)
- [Rule Tests](https://github.com/pdugan20/claudelint/blob/main/tests/rules/plugin/plugin-manifest-mismatch.test.ts)

## Version

Available since: v0.15.0
