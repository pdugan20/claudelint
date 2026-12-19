---
description: "plugin.json must be in .claude-plugin/ directory, not at repository root"
---

# plugin-json-wrong-location

<RuleHeader description="plugin.json must be in .claude-plugin/ directory, not at repository root" severity="error" :fixable="false" :configurable="false" category="Plugin" />

<llm-only>

Severity: error · Recommended: error · Fixable: no · Configurable: no

</llm-only>

[Claude Code plugin files](/validators/plugin) · Enabled in recommended · [All rules in this category](/rules/overview#plugin)

## Rule Details

The plugin.json manifest must be located at .claude-plugin/plugin.json for Claude Code to discover the plugin. Placing it at the repository root or any other location will cause the plugin to not be recognized. This rule checks whether the file path includes the .claude-plugin/ directory segment. A root plugin.json whose `$schema` is the Agent Plugins portable manifest schema, and a Codex manifest at .codex-plugin/plugin.json, are separate plugin formats and are not reported.

### Incorrect

plugin.json placed at the repository root

```yaml
my-plugin/
  plugin.json        <-- wrong location
  .claude/
    skills/
```

Portable Agent Plugins manifest at the root, beside the Claude Code manifest

```yaml
my-plugin/
  plugin.json        <-- declares https://agent-plugins.org/schemas/... as $schema
  .claude-plugin/
    plugin.json
  skills/
```

### Correct

plugin.json inside .claude-plugin/ directory

```yaml
my-plugin/
  .claude-plugin/
    plugin.json      <-- correct location
  .claude/
    skills/
```

## How To Fix

Move plugin.json to the .claude-plugin/ directory at the root of your plugin repository so it resides at .claude-plugin/plugin.json.

## Options

This rule does not have any configuration options.

## Configure this rule

To disable this rule, merge this [rule setting](/guide/configuration#rules) into your configuration. Keep your existing preset.

```json
{
  "extends": "claudelint:recommended",
  "rules": {
    "plugin-json-wrong-location": "off"
  }
}
```

## Related Rules

- [`plugin-components-wrong-location`](/rules/plugin/plugin-components-wrong-location)

## Resources

- [Rule Implementation](https://github.com/pdugan20/claudelint/blob/main/src/rules/plugin/plugin-json-wrong-location.ts)
- [Rule Tests](https://github.com/pdugan20/claudelint/blob/main/tests/rules/plugin/plugin-json-wrong-location.test.ts)

## Version

Available since: v0.2.0
