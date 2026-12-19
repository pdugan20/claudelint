---
description: Validate .mcp.json and Codex config.toml MCP servers for transport types, URL formats, environment variable syntax, and server command validity with claudelint.
---

# MCP Servers Validator

The MCP validator checks Claude Code's `.mcp.json` files and the `[mcp_servers]` tables in Codex's `.codex/config.toml`.

## What It Checks

- Transport type validity (stdio, SSE, HTTP, WebSocket)
- URL format validation per transport type
- Environment variable syntax
- Variable expansion patterns
- Command validation for stdio transport

## Codex config.toml

Codex configures MCP servers in `[mcp_servers.<id>]` tables of `.codex/config.toml`. Two rules check them, whatever your `targets`, since only Codex reads the file:

- [`mcp-codex-server-invalid`](/rules/mcp/mcp-codex-server-invalid) checks each setting's type and allowed values, a server with both `command` and `url`, and settings for the other transport.
- [`mcp-codex-server-unknown-keys`](/rules/mcp/mcp-codex-server-unknown-keys) reports settings Codex doesn't define, such as `headers` or `type` copied from an `.mcp.json`.

A project's config only needs the settings it changes. A server with just `enabled = true` is accepted, because Codex merges it with the same server in your user config.

For the `[[hooks.<Event>]]` tables in the same file, see [Codex hooks](/validators/hooks#claude-code-and-codex).

## Rules

<!--@include: ../data/featured/mcp.md-->

## CLI usage

```bash
npx claudelint validate-mcp
```

Add `--verbose` for more detail. To preview automatic fixes across the project, use [`check-all --fix-dry-run`](/guide/auto-fix).

## Plugin skill

With the [plugin](/integrations/claude-code-plugin) installed, use `/claudelint:validate-mcp` in Claude Code or `$validate-mcp` in Codex.

## See Also

- [Claude Code MCP Servers](https://code.claude.com/docs/en/mcp) - Official MCP documentation
- [Configuration](/guide/configuration) - Customize rule severity
