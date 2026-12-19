---
description: "A path in a plugin's Codex settings does not start with ./, leaves the plugin or is missing"
---

# plugin-codex-paths-invalid

<RuleHeader description="A path in a plugin's Codex settings does not start with ./, leaves the plugin or is missing" severity="error" :fixable="false" :configurable="false" category="Plugin" />

<llm-only>

Severity: error · Recommended: error · Fixable: no · Configurable: no

</llm-only>

[Codex plugin manifests](/validators/plugin) · Enabled in recommended · [All rules in this category](/rules/overview#plugin)

## Rule Details

Paths in a plugin's OpenAI-specific settings are relative to the plugin root and start with `./`. That holds for the `extensions["com.openai"]` object in the root `plugin.json` and for `.codex-plugin/plugin.json`, whose paths also resolve from the plugin root, the folder that holds `.codex-plugin/`. This rule checks `skills`, `mcpServers`, `apps`, `onboardingSkill`, each path in `hooks`, and the icon, logo and screenshot paths in `interface`. Each path must start with `./`, stay inside the plugin root after symlinks are followed, and exist. Values with a URL scheme, such as `https://`, are skipped.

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

Write the path from the plugin root with a leading ./, and keep the file inside the plugin. In .codex-plugin/plugin.json, the plugin root is the folder above .codex-plugin/.

## Options

This rule does not have any configuration options.

## Configure this rule

To disable this rule, merge this [rule setting](/guide/configuration#rules) into your configuration. Keep your existing preset.

```json
{
  "extends": "claudelint:recommended",
  "rules": {
    "plugin-codex-paths-invalid": "off"
  }
}
```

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
