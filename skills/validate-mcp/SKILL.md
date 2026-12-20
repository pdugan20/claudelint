---
name: validate-mcp
description: Validates MCP server configuration in .mcp.json and Codex's .codex/config.toml. Use when user asks to "check my .mcp.json", "why isn't my MCP working", "MCP config errors", "validate MCP servers", or "MCP connection failed". Validates transport types (stdio, sse, http, websocket), server names, URLs, and environment variables.
version: 1.1.1
argument-hint: "[flags]"
allowed-tools:
  - Bash(npm exec --no -- claudelint:*)
---

# Validate MCP Servers

Runs `npm exec --no -- claudelint validate-mcp` to validate `.mcp.json` configuration files.

## Usage

Run this command from the project directory. Keep the `npm exec --no --` prefix. Do not append `echo $?` or chain other commands. Ask before installing a missing CLI.

```bash
npm exec --no -- claudelint validate-mcp $ARGUMENTS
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
npm exec --no -- claudelint validate-mcp
npm exec --no -- claudelint validate-mcp --path /path/to/.mcp.json
```

## See Also

- [validate-all](../validate-all/SKILL.md) - Run all validators
