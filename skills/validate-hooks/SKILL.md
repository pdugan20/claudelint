---
name: validate-hooks
description: Validates Claude Code and Codex hooks files for schema, events, and commands. Use when user asks to "check my hooks", "validate hooks.json", "hook errors", "why isn't my hook firing", or "hook event types". Checks events, handler types, matcher patterns, timeouts, and command script references in hooks/hooks.json, .codex/hooks.json and inline [hooks] tables in .codex/config.toml.
version: 1.1.1
argument-hint: "[flags]"
allowed-tools:
  - Bash(node "${CLAUDE_PLUGIN_ROOT}/.claude-plugin/scripts/claudelint.js" *)
---

# Validate Hooks

Run `node "${CLAUDE_PLUGIN_ROOT}/.claude-plugin/scripts/claudelint.js" validate-hooks` for plugin `hooks/hooks.json`, Codex `.codex/hooks.json` and inline `[hooks]` in `.codex/config.toml`. Run `node "${CLAUDE_PLUGIN_ROOT}/.claude-plugin/scripts/claudelint.js" validate-settings` for Claude Code project hooks in settings.

## Usage

Run the bundled launcher from the project directory. If the host leaves the plugin root unexpanded, use the absolute directory two levels above this skill’s `SKILL.md` directory. Use the exit code the tool reports. Do not append `echo $?` or chain other commands. If the package is missing, ask before installing it.

```bash
node "${CLAUDE_PLUGIN_ROOT}/.claude-plugin/scripts/claudelint.js" validate-hooks $ARGUMENTS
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
node "${CLAUDE_PLUGIN_ROOT}/.claude-plugin/scripts/claudelint.js" validate-hooks
node "${CLAUDE_PLUGIN_ROOT}/.claude-plugin/scripts/claudelint.js" validate-hooks --path /path/to/hooks.json
```

## See Also

- [validate-all](../validate-all/SKILL.md) - Run all validators
