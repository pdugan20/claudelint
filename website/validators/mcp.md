---
description: Validate .mcp.json configuration files for transport types, URL formats, environment variable syntax, and server command validity with claudelint.
---

# MCP Servers Validator

The MCP validator checks `.mcp.json` configuration files for transport types, URLs, environment variables, and server configuration.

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
npx claudelint validate-mcp
npx claudelint validate-mcp --verbose
```

## Plugin Skill

With the [claudelint plugin](/integrations/claude-code-plugin) installed, run `/claudelint:validate-mcp` in Claude Code.

## See Also

- [Claude Code MCP Servers](https://code.claude.com/docs/en/mcp) - Official MCP documentation
- [Configuration](/guide/configuration) - Customize rule severity
