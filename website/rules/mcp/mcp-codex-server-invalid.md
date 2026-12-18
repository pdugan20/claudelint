---
description: "An MCP server in .codex/config.toml has a wrong type or mixes transports"
---

# mcp-codex-server-invalid

<RuleHeader description="An MCP server in .codex/config.toml has a wrong type or mixes transports" severity="error" :fixable="false" :configurable="false" category="MCP" />

## Rule Details

Codex configures MCP servers in `[mcp_servers.<id>]` tables of `.codex/config.toml`. A stdio server sets `command`, and can add `args`, `env`, `env_vars` and `cwd`. A streamable HTTP server sets `url`, and can add `auth`, `oauth`, `bearer_token_env_var`, the header settings, `scopes` and `oauth_resource`. This rule checks each documented setting's type and allowed values, such as `auth = "oauth" | "chatgpt"` and `default_tools_approval_mode = "auto" | "prompt" | "writes" | "approve"`. It reports a server with both `command` and `url`, a setting for the other transport, and an `oauth.client_secret` without `oauth.client_id`. A server with neither is accepted: a project config can switch on a server from your user config with only `enabled = true`, and Codex merges the two. The file is checked whenever it exists, whatever your `targets`, since only Codex reads it.

### Incorrect

A stdio server with an HTTP setting

```toml
[mcp_servers.docs]
command = "npx"
args = ["-y", "docs-mcp"]
bearer_token_env_var = "DOCS_TOKEN"
```

Args as a single string

```toml
[mcp_servers.docs]
command = "npx"
args = "-y docs-mcp"
```

### Correct

A stdio server and an HTTP server

```toml
[mcp_servers.docs]
command = "npx"
args = ["-y", "docs-mcp"]
enabled_tools = ["search"]

[mcp_servers.figma]
url = "https://mcp.figma.com/mcp"
bearer_token_env_var = "FIGMA_OAUTH_TOKEN"
```

## How To Fix

Fix the reported value, keep one of command or url, and remove settings for the transport the server does not use.

## Options

This rule does not have any configuration options.

## Related Rules

- [`mcp-codex-server-unknown-keys`](/rules/mcp/mcp-codex-server-unknown-keys)
- [`mcp-invalid-transport`](/rules/mcp/mcp-invalid-transport)

## Further Reading

- [Codex: Configuration reference](https://learn.chatgpt.com/docs/config-file/config-reference)

## Resources

- [Rule Implementation](https://github.com/pdugan20/claudelint/blob/main/src/rules/mcp/mcp-codex-server-invalid.ts)
- [Rule Tests](https://github.com/pdugan20/claudelint/blob/main/tests/rules/mcp/mcp-codex-server-invalid.test.ts)

## Version

Available since: v0.15.0
