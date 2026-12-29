---
description: Validate .mcp.json configuration files for transport types, URL formats, environment variable syntax, and server command validity with claudelint.
---

# MCP Servers Validator

Claude Code defines MCP servers in `.mcp.json`. Codex uses `[mcp_servers.<id>]` tables in `.codex/config.toml`, which claudelint checks whenever the file exists, regardless of `targets`.

For Codex stdio servers, `command` goes with settings such as `args`, `env`, `env_vars` and `cwd`. For HTTP servers, `url` goes with authentication, headers and scopes. See the [Codex configuration reference](https://learn.chatgpt.com/docs/config-file/config-reference) for allowed values.

## What It Checks

- Transport type validity (stdio, SSE, HTTP, WebSocket)
- URL format validation per transport type
- Environment variable syntax
- Variable expansion patterns
- Command validation for stdio transport

## Rules

<!--@include: ../data/featured/mcp.md-->

## CLI Usage

```bash
npx --no claudelint validate-mcp
npx --no claudelint validate-mcp --verbose
```

## Plugin Skill

With the [claudelint plugin](/integrations/claude-code-plugin) installed, run `/claudelint:validate-mcp` in Claude Code.

## See Also

- [Claude Code MCP Servers](https://code.claude.com/docs/en/mcp) - Official MCP documentation
- [Configuration](/guide/configuration) - Customize rule severity
