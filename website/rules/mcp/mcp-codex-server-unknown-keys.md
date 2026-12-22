---
description: "Codex MCP server settings contain an unrecognized key"
---

# mcp-codex-server-unknown-keys

<RuleHeader description="Codex MCP server settings contain an unrecognized key" severity="warn" :fixable="false" :configurable="false" category="MCP" />

<llm-only>

Severity: warn · Recommended: warn · Fixable: no · Configurable: no

</llm-only>

[Codex MCP servers](/validators/mcp) · Enabled in recommended

## Rule Details

Codex checks cover each `[mcp_servers.<id>]` table, its `oauth` settings and each `tools.<tool>` table. An unfamiliar key often comes from copying a Claude Code configuration. Codex uses `http_headers` for HTTP headers and infers the transport from `command` or `url`.

### Incorrect

Claude Code setting names in a Codex config

```toml
[mcp_servers.figma]
type = "http"
url = "https://mcp.figma.com/mcp"
headers = { Authorization = "Bearer token" }
```

### Correct

Codex's setting names

```toml
[mcp_servers.figma]
url = "https://mcp.figma.com/mcp"
http_headers = { "X-Team" = "design" }
```

## How To Fix

Rename `headers` to `http_headers` and remove an explicit `type`. For other keys, check the Codex configuration reference.

## Related Rules

- [`mcp-codex-server-invalid`](/rules/mcp/mcp-codex-server-invalid)

## Further Reading

- [Codex: Configuration reference](https://learn.chatgpt.com/docs/config-file/config-reference)

## Resources

- [Rule Implementation](https://github.com/pdugan20/claudelint/blob/main/src/rules/mcp/mcp-codex-server-unknown-keys.ts)
- [Rule Tests](https://github.com/pdugan20/claudelint/blob/main/tests/rules/mcp/mcp-codex-server-unknown-keys.test.ts)

## Version

Available since: v0.15.0
