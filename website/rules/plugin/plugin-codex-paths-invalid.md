---
description: "Codex plugin paths must start with ./ and point to existing files or folders inside the plugin"
---

# plugin-codex-paths-invalid

<RuleHeader description="Codex plugin paths must start with ./ and point to existing files or folders inside the plugin" severity="error" :fixable="false" :configurable="false" category="Plugin" />

<llm-only>

Severity: error · Recommended: error · Fixable: no · Configurable: no

</llm-only>

[Codex plugin manifests](/validators/plugin) · Enabled in recommended

## Rule Details

Paths in `.codex-plugin/plugin.json` and `extensions["com.openai"]` resolve from the plugin root, the directory containing `.codex-plugin/`.

The check covers skills, MCP servers, apps, onboarding skills, hook paths and interface images. Local paths must start with `./`, exist and stay inside the plugin after resolving symlinks. URLs are skipped.

### Incorrect

A path without ./ and one that leaves the plugin

```json
{
  "name": "my-plugin",
  "skills": "skills/",
  "apps": "../shared/.app.json"
}
```

### Correct

Paths from the plugin root

```json
{
  "name": "my-plugin",
  "skills": "./skills/",
  "apps": "./.app.json"
}
```

## How To Fix

Write the path from the plugin root, starting with `./`. Verify the file or directory exists and any symlink resolves inside the plugin.

## Related Rules

- [`plugin-codex-manifest-invalid`](/rules/plugin/plugin-codex-manifest-invalid)
- [`plugin-missing-file`](/rules/plugin/plugin-missing-file)

## Further Reading

- [OpenAI: Package your plugin, path rules](https://developers.openai.com/plugins/build/plugins)

## Resources

- [Rule Implementation](https://github.com/pdugan20/claudelint/blob/main/src/rules/plugin/plugin-codex-paths-invalid.ts)
- [Rule Tests](https://github.com/pdugan20/claudelint/blob/main/tests/rules/plugin/plugin-codex-paths-invalid.test.ts)

## Version

Available since: v0.14.0
