---
name: validate-mcp
description: Validates MCP server configuration in .mcp.json and Codex's .codex/config.toml. Use when user asks to "check my .mcp.json", "why isn't my MCP working", "MCP config errors", "validate MCP servers", or "MCP connection failed". Validates transport types (stdio, sse, http, websocket), server names, URLs, and environment variables.
version: 1.1.1
argument-hint: "[flags]"
allowed-tools:
  - Bash(node "${CLAUDE_PLUGIN_ROOT}/.claude-plugin/scripts/claudelint.js" *)
---

# Validate MCP Servers

Runs `node "${CLAUDE_PLUGIN_ROOT}/.claude-plugin/scripts/claudelint.js" validate-mcp` to validate `.mcp.json` configuration files.

## Usage

Run the bundled launcher from the project directory. If the host leaves the plugin root unexpanded, use the absolute directory two levels above this skill’s `SKILL.md` directory. Use the exit code the tool reports. Do not append `echo $?` or chain other commands. If the package is missing, ask before installing it.

```bash
node "${CLAUDE_PLUGIN_ROOT}/.claude-plugin/scripts/claudelint.js" validate-mcp $ARGUMENTS
```

## Options

- `--path <path>` - Custom path to .mcp.json
- `--verbose` - Show detailed output
- `--warnings-as-errors` - Treat warnings as errors

## What Gets Validated

- JSON syntax
- Server name uniqueness and consistency
- Transport type (stdio, sse)
- Stdio transport (command validation)
- SSE transport (URL validation)
- Variable expansion patterns (${VAR}, ${VAR:-default})
- Environment variables

## Examples

```bash
node "${CLAUDE_PLUGIN_ROOT}/.claude-plugin/scripts/claudelint.js" validate-mcp
node "${CLAUDE_PLUGIN_ROOT}/.claude-plugin/scripts/claudelint.js" validate-mcp --path /path/to/.mcp.json
```

## See Also

- [validate-all](../validate-all/SKILL.md) - Run all validators
