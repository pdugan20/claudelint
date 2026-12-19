---
description: "A plugin's Codex settings are not valid JSON or have a field of the wrong type"
---

# plugin-codex-manifest-invalid

<RuleHeader description="A plugin's Codex settings are not valid JSON or have a field of the wrong type" severity="error" :fixable="false" :configurable="false" category="Plugin" />

<llm-only>

Severity: error · Recommended: error · Fixable: no · Configurable: no

</llm-only>

[Codex plugin manifests](/validators/plugin) · Enabled in recommended · [All rules in this category](/rules/overview#plugin)

## Rule Details

Codex reads a plugin's OpenAI-specific settings from the `extensions["com.openai"]` object in the root `plugin.json`, or from `.codex-plugin/plugin.json` in packages that predate portable manifests. This rule checks that the Codex manifest is a JSON object and that documented fields have the right types: `skills`, `mcpServers`, `apps` and `onboardingSkill` are strings, `hooks` is a path, a list of paths, an inline hooks object or a list of them, and `interface` is an object whose text fields are strings and whose `defaultPrompt` and `capabilities` are lists of strings. Fields the documentation does not list are allowed, because published plugins use some. Paths are checked by `plugin-codex-paths-invalid`.

### Incorrect

defaultPrompt as a single string

```json
{
  "name": "my-plugin",
  "interface": { "defaultPrompt": "Use My Plugin to triage follow-ups." }
}
```

### Correct

defaultPrompt as a list

```json
{
  "name": "my-plugin",
  "interface": { "defaultPrompt": ["Use My Plugin to triage follow-ups."] }
}
```

## How To Fix

Fix the JSON syntax or change the field reported to the documented type.

## Options

This rule does not have any configuration options.

## Configure this rule

To disable this rule, merge this [rule setting](/guide/configuration#rules) into your configuration. Keep your existing preset.

```json
{
  "extends": "claudelint:recommended",
  "rules": {
    "plugin-codex-manifest-invalid": "off"
  }
}
```

## Related Rules

- [`plugin-codex-paths-invalid`](/rules/plugin/plugin-codex-paths-invalid)
- [`plugin-portable-manifest-invalid`](/rules/plugin/plugin-portable-manifest-invalid)

## Further Reading

- [OpenAI: Package your plugin](https://developers.openai.com/plugins/build/plugins)

## Resources

- [Rule Implementation](https://github.com/pdugan20/claudelint/blob/main/src/rules/plugin/plugin-codex-manifest-invalid.ts)
- [Rule Tests](https://github.com/pdugan20/claudelint/blob/main/tests/rules/plugin/plugin-codex-manifest-invalid.test.ts)

## Version

Available since: v0.14.0
