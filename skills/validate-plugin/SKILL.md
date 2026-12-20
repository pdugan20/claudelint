---
name: validate-plugin
description: Validates Claude Code and Codex plugin manifests (.claude-plugin/plugin.json, portable plugin.json and .codex-plugin/plugin.json). Use when user asks to "check my plugin.json", "validate plugin.json", "plugin errors", or "why isn't my plugin loading". Validates JSON syntax, required fields (name, version, description), semantic versioning, component paths, and whether a plugin's manifests agree.
version: 1.1.1
argument-hint: "[flags]"
allowed-tools:
  - Bash(npm exec --no -- claudelint:*)
---

# Validate Plugin Manifests

Runs `npm exec --no -- claudelint validate-plugin` to validate `.claude-plugin/plugin.json` files.

## Usage

Run this command from the project directory. Keep the `npm exec --no --` prefix. Do not append `echo $?` or chain other commands. Ask before installing a missing CLI.

```bash
npm exec --no -- claudelint validate-plugin $ARGUMENTS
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
npm exec --no -- claudelint validate-plugin
npm exec --no -- claudelint validate-plugin --path /path/to/plugin.json
```

## See Also

- [validate-all](../validate-all/SKILL.md) - Run all validators
