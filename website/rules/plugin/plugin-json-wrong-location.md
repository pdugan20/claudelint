---
description: "The Claude Code plugin manifest belongs at .claude-plugin/plugin.json"
---

# plugin-json-wrong-location

<RuleHeader description="The Claude Code plugin manifest belongs at .claude-plugin/plugin.json" severity="error" :fixable="false" :configurable="false" category="Plugin" />

<llm-only>

Severity: error · Recommended: error · Fixable: no · Configurable: no

</llm-only>

[Claude Code plugin files](/validators/plugin) · Enabled in recommended

## Rule Details

Claude Code discovers a plugin through `.claude-plugin/plugin.json`. A Claude Code manifest at the plugin root goes undiscovered.

A root `plugin.json` with an Agent Plugins `$schema` is a valid portable manifest. Codex also accepts a separate manifest at `.codex-plugin/plugin.json`. Both locations are exempt from this check.

### Incorrect

Claude Code manifest placed at the plugin root

```yaml
my-plugin/
  plugin.json        <-- wrong location
  .claude/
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

Portable Agent Plugins manifest at the root, beside the Claude Code manifest

```yaml
my-plugin/
  plugin.json        <-- declares https://agent-plugins.org/schemas/... as $schema
  .claude-plugin/
    plugin.json
  skills/
```

## How To Fix

Move the Claude Code manifest to `.claude-plugin/plugin.json` at the plugin root.

## Related Rules

- [`plugin-components-wrong-location`](/rules/plugin/plugin-components-wrong-location)

## Resources

- [Rule Implementation](https://github.com/pdugan20/claudelint/blob/main/src/rules/plugin/plugin-json-wrong-location.ts)
- [Rule Tests](https://github.com/pdugan20/claudelint/blob/main/tests/rules/plugin/plugin-json-wrong-location.test.ts)

## Version

Available since: v0.2.0
