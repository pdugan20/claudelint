---
description: "Plugin components belong at the plugin root"
---

# plugin-components-wrong-location

<RuleHeader description="Plugin components belong at the plugin root" severity="warn" :fixable="false" :configurable="false" category="Plugin" />

<llm-only>

Severity: warn · Recommended: warn · Fixable: no · Configurable: no

</llm-only>

[Claude Code plugin files](/validators/plugin) · Enabled in recommended · [All rules in this category](/rules/overview#plugin)

## Rule Details

Keep `plugin.json` and `marketplace.json` in `.claude-plugin/`. Put directories such as `skills/`, `agents/`, `commands/` and `hooks/` alongside `.claude-plugin/` at the plugin root.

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

Skills at the plugin root

```yaml
my-plugin/
  .claude-plugin/
    plugin.json
  skills/           <-- correct location
    my-skill/
```

## How To Fix

Move the component directory to the plugin root and update its path in `plugin.json`.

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
