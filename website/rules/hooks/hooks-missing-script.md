---
description: "Hook scripts must reference existing files"
---

# hooks-missing-script

<RuleHeader description="Hook scripts must reference existing files" severity="error" :fixable="false" :configurable="false" category="Hooks" />

<llm-only>

Severity: error · Recommended: error · Fixable: no · Configurable: no

</llm-only>

[Hook definitions](/validators/hooks) · Enabled in recommended · [All rules in this category](/rules/overview#hooks)

## Rule Details

This rule checks that hook commands pointing to relative script paths (starting with ./ or ../) reference files that actually exist on disk. In project `.claude/settings.json` and `.claude/settings.local.json`, paths are checked relative to the project root; in other hook configuration files, paths are checked relative to the configuration directory. This is a static check: it cannot account for working-directory changes during a session. It skips validation for inline shell commands (containing spaces or shell operators), commands with variable expansions, and absolute paths or commands expected to be in PATH. A missing script will cause the hook to fail at runtime, breaking the intended automation workflow. In files Codex reads, the rule also checks the script a command runs when its path starts with `${PLUGIN_ROOT}` (or `${CLAUDE_PLUGIN_ROOT}`), against the plugin root, or with `$(git rev-parse --show-toplevel)`, against the repository root. Only the first such path before a redirection or pipe is checked, since later paths can be outputs. Relative paths in Codex hooks are not checked, because Codex runs hooks from the session folder.

### Incorrect

Hook referencing a script that does not exist

```json
{
  "hooks": {
    "PreToolUse": [
      {
        "matcher": "*",
        "hooks": [{ "type": "command", "command": "./scripts/missing.sh" }]
      }
    ]
  }
}
```

### Correct

Hook referencing an existing script file

```json
{
  "hooks": {
    "PreToolUse": [
      {
        "matcher": "*",
        "hooks": [{ "type": "command", "command": "./scripts/lint.sh" }]
      }
    ]
  }
}
```

## How To Fix

Verify the script path is correct and the file exists. Create the missing script file if needed, or update the command to point to the correct location.

## Options

This rule does not have any configuration options.

## Configure this rule

To disable this rule, merge this [rule setting](/guide/configuration#rules) into your configuration. Keep your existing preset.

```json
{
  "extends": "claudelint:recommended",
  "rules": {
    "hooks-missing-script": "off"
  }
}
```

## Related Rules

- [`hooks-invalid-event`](/rules/hooks/hooks-invalid-event)

## Resources

- [Rule Implementation](https://github.com/pdugan20/claudelint/blob/main/src/rules/hooks/hooks-missing-script.ts)
- [Rule Tests](https://github.com/pdugan20/claudelint/blob/main/tests/rules/hooks/hooks-missing-script.test.ts)

## Version

Available since: v0.2.0
