---
name: validate-hooks
description: Validates Claude Code and Codex hooks files for schema, events, and commands. Use when user asks to "check my hooks", "validate hooks.json", "hook errors", "why isn't my hook firing", or "hook event types". Checks events, handler types, matcher patterns, timeouts, and command script references in hooks/hooks.json, .codex/hooks.json and inline [hooks] tables in .codex/config.toml.
version: 1.1.0
argument-hint: "[flags]"
allowed-tools:
  - Bash(claudelint:*)
---

# Validate Hooks

Run `claudelint validate-hooks` for plugin `hooks/hooks.json`, Codex `.codex/hooks.json` and inline `[hooks]` in `.codex/config.toml`. Run `claudelint validate-settings` for Claude Code project hooks in settings.

## Usage

```bash
claudelint validate-hooks $ARGUMENTS
```

## Options

- `--path <path>` - Custom path to hooks.json
- `--verbose` - Show detailed output
- `--warnings-as-errors` - Treat warnings as errors

## What Gets Validated

- JSON syntax
- Hook events such as `PreToolUse` and `UserPromptSubmit`
- Hook types (command, prompt, agent)
- Matcher validation (tool names, regex patterns)
- Command script file existence

## Examples

```bash
claudelint validate-hooks
claudelint validate-hooks --path /path/to/hooks.json
```

## See Also

- [validate-all](../validate-all/SKILL.md) - Run all validators
