---
description: "Plugin components should be in .claude/ not .claude-plugin/"
---

# plugin-components-wrong-location

<RuleHeader description="Plugin components should be in .claude/ not .claude-plugin/" severity="warn" :fixable="false" :configurable="false" category="Plugin" />

<llm-only>

Severity: warn · Recommended: warn · Fixable: no · Configurable: no

</llm-only>

[Claude Code plugin files](/validators/plugin) · Enabled in recommended · [All rules in this category](/rules/overview#plugin)

## Rule Details

Plugin components such as skills, agents, hooks, commands, mcpServers, lspServers, and outputStyles should be located in the .claude/ directory. The .claude-plugin/ directory is reserved for plugin metadata like plugin.json and marketplace.json. Placing components in .claude-plugin/ may cause them to not be discovered correctly by Claude Code.

### Incorrect

Skills placed in .claude-plugin/ directory

```yaml
my-plugin/
  .claude-plugin/
    plugin.json
    skills/         <-- wrong location
      my-skill/
```

### Correct

Skills placed in .claude/ directory

```yaml
my-plugin/
  .claude-plugin/
    plugin.json
  .claude/
    skills/           <-- correct location
      my-skill/
```

## How To Fix

Move the component directories (skills, agents, hooks, commands, mcpServers, lspServers, outputStyles) from .claude-plugin/ to .claude/ and update any path references in plugin.json accordingly.

## Options

This rule does not have any configuration options.

## Configure this rule

To disable this rule, merge this [rule setting](/guide/configuration#rules) into your configuration. Keep your existing preset.

```json
{
  "extends": "claudelint:recommended",
  "rules": {
    "plugin-components-wrong-location": "off"
  }
}
```

## Related Rules

- [`plugin-json-wrong-location`](/rules/plugin/plugin-json-wrong-location)
- [`plugin-missing-file`](/rules/plugin/plugin-missing-file)

## Resources

- [Rule Implementation](https://github.com/pdugan20/claudelint/blob/main/src/rules/plugin/plugin-components-wrong-location.ts)
- [Rule Tests](https://github.com/pdugan20/claudelint/blob/main/tests/rules/plugin/plugin-components-wrong-location.test.ts)

## Version

Available since: v0.2.0
