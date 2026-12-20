---
name: validate-plugin
description: Validates Claude Code and Codex plugin manifests (.claude-plugin/plugin.json, portable plugin.json and .codex-plugin/plugin.json). Use when user asks to "check my plugin.json", "validate plugin.json", "plugin errors", or "why isn't my plugin loading". Validates JSON syntax, required fields (name, version, description), semantic versioning, component paths, and whether a plugin's manifests agree.
version: 1.1.1
argument-hint: "[flags]"
allowed-tools:
  - Bash(node "${CLAUDE_PLUGIN_ROOT}/.claude-plugin/scripts/claudelint.js" *)
---

# Validate Plugin Manifests

Runs `node "${CLAUDE_PLUGIN_ROOT}/.claude-plugin/scripts/claudelint.js" validate-plugin` to validate `.claude-plugin/plugin.json` files.

## Usage

Run the bundled launcher from the project directory. If the host leaves the plugin root unexpanded, use the absolute directory two levels above this skill’s `SKILL.md` directory. Use the exit code the tool reports. Do not append `echo $?` or chain other commands. If the package is missing, ask before installing it.

```bash
node "${CLAUDE_PLUGIN_ROOT}/.claude-plugin/scripts/claudelint.js" validate-plugin $ARGUMENTS
```

## Options

- `--path <path>` - Custom path to plugin.json
- `--verbose` - Show detailed output
- `--warnings-as-errors` - Treat warnings as errors

## What Gets Validated

- JSON syntax
- Required fields (name, version, description)
- Semantic versioning (x.y.z format)
- Skill file references (checks if referenced skills exist)
- Optional fields (homepage, repository, author, license)

## Examples

```bash
node "${CLAUDE_PLUGIN_ROOT}/.claude-plugin/scripts/claudelint.js" validate-plugin
node "${CLAUDE_PLUGIN_ROOT}/.claude-plugin/scripts/claudelint.js" validate-plugin --path /path/to/plugin.json
```

## See Also

- [validate-all](../validate-all/SKILL.md) - Run all validators
