---
name: validate-settings
description: Validates Claude Code settings.json files for schema, permissions, and security. Use when user asks to "check my settings", "validate settings.json", "permission errors", "environment variable issues", or "settings syntax errors". Validates model names, permission rules, hooks configuration, and environment variables.
version: 1.0.1
argument-hint: "[flags]"
allowed-tools:
  - Bash(npm exec --no -- claudelint:*)
---

# Validate Settings

Runs `npm exec --no -- claudelint validate-settings` to validate `.claude/settings.json` and `.claude/settings.local.json` files.

## Usage

Run this command from the project directory. Keep the `npm exec --no --` prefix. Do not append `echo $?` or chain other commands. Ask before installing a missing CLI.

```bash
npm exec --no -- claudelint validate-settings $ARGUMENTS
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
npm exec --no -- claudelint validate-settings
npm exec --no -- claudelint validate-settings --path /path/to/settings.json
```

## See Also

- [validate-all](../validate-all/SKILL.md) - Run all validators
