---
description: "Codex MCP servers must use valid settings for a single transport"
---

# mcp-codex-server-invalid

<RuleHeader description="Codex MCP servers must use valid settings for a single transport" severity="error" :fixable="false" :configurable="false" category="MCP" />

<llm-only>

Severity: error · Recommended: error · Fixable: no · Configurable: no

</llm-only>

[Codex MCP servers](/validators/mcp) · Enabled in recommended

## Rule Details

In `.codex/config.toml`, each `[mcp_servers.<id>]` table must use valid setting types and values. Stdio servers use `command`. HTTP servers use `url`. Mixing transports or their settings produces an error.

Codex merges user and project settings, so `enabled = true` can stand alone. An OAuth client secret must be nonempty. A client ID may be inherited, but an explicitly empty ID alongside a secret is invalid.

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

Correct the reported value and remove settings for the other transport. For example, use `args` with `command` and `bearer_token_env_var` with `url`.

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
