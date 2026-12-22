---
description: "Codex plugin settings must use valid JSON and field types"
---

# plugin-codex-manifest-invalid

<RuleHeader description="Codex plugin settings must use valid JSON and field types" severity="error" :fixable="false" :configurable="false" category="Plugin" />

<llm-only>

Severity: error · Recommended: error · Fixable: no · Configurable: no

</llm-only>

[Codex plugin manifests](/validators/plugin) · Enabled in recommended

## Rule Details

Codex reads `extensions["com.openai"]` in the root `plugin.json` or a separate `.codex-plugin/plugin.json`. Settings must form a JSON object. Unknown keys are allowed.

`apps` and `onboardingSkill` take strings, as do `skills` and `mcpServers` in the separate manifest. `hooks` accepts paths or inline objects, singly or in lists. In `interface`, `defaultPrompt` and `capabilities` take lists of strings.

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

Fix the JSON syntax or match the reported field to its expected type. For example, wrap a single `defaultPrompt` in an array.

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
