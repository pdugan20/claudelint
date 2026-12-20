---
name: validate-settings
description: Validates Claude Code settings.json files for schema, permissions, and security. Use when user asks to "check my settings", "validate settings.json", "permission errors", "environment variable issues", or "settings syntax errors". Validates model names, permission rules, hooks configuration, and environment variables.
version: 1.0.1
argument-hint: "[flags]"
allowed-tools:
  - Bash(node "${CLAUDE_PLUGIN_ROOT}/.claude-plugin/scripts/claudelint.js" *)
---

# Validate Settings

Runs `node "${CLAUDE_PLUGIN_ROOT}/.claude-plugin/scripts/claudelint.js" validate-settings` to validate `.claude/settings.json` and `.claude/settings.local.json` files.

## Usage

Run the bundled launcher from the project directory. If the host leaves the plugin root unexpanded, use the absolute directory two levels above this skill’s `SKILL.md` directory. Use the exit code the tool reports. Do not append `echo $?` or chain other commands. If the package is missing, ask before installing it.

```bash
node "${CLAUDE_PLUGIN_ROOT}/.claude-plugin/scripts/claudelint.js" validate-settings $ARGUMENTS
```

## Options

- `--path <path>` - Custom path to settings.json
- `--verbose` - Show detailed output
- `--warnings-as-errors` - Treat warnings as errors

## What Gets Validated

- JSON syntax
- Model validation (sonnet, opus, haiku)
- Permission rules (tool names, actions: allow/block)
- Hooks configuration
- Environment variables (naming, empty values, secrets detection)

## Examples

```bash
node "${CLAUDE_PLUGIN_ROOT}/.claude-plugin/scripts/claudelint.js" validate-settings
node "${CLAUDE_PLUGIN_ROOT}/.claude-plugin/scripts/claudelint.js" validate-settings --path /path/to/settings.json
```

## See Also

- [validate-all](../validate-all/SKILL.md) - Run all validators
