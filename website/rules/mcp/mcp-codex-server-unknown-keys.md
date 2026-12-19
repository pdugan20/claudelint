---
description: "An MCP server in .codex/config.toml has a setting Codex does not define"
---

# mcp-codex-server-unknown-keys

<RuleHeader description="An MCP server in .codex/config.toml has a setting Codex does not define" severity="warn" :fixable="false" :configurable="false" category="MCP" />

<llm-only>

Severity: warn · Recommended: warn · Fixable: no · Configurable: no

</llm-only>

[Codex MCP servers](/validators/mcp) · Enabled in recommended · [All rules in this category](/rules/overview#mcp)

## Rule Details

This rule compares each `[mcp_servers.<id>]` table, its `oauth` table and each `tools.<tool>` table with the settings Codex documents. Settings from Claude Code's `.mcp.json` often look right but differ, for example `headers`, which is `http_headers` in Codex, and `type`, which Codex infers from `command` or `url`.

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

Rename the setting to Codex's name, or remove it if Codex has no equivalent.

## Options

This rule does not have any configuration options.

## Configure this rule

To disable this rule, merge this [rule setting](/guide/configuration#rules) into your configuration. Keep your existing preset.

```json
{
  "extends": "claudelint:recommended",
  "rules": {
    "mcp-codex-server-unknown-keys": "off"
  }
}
```

## Related Rules

- [`mcp-codex-server-invalid`](/rules/mcp/mcp-codex-server-invalid)

## Further Reading

- [Codex: Configuration reference](https://learn.chatgpt.com/docs/config-file/config-reference)

## Resources

- [Rule Implementation](https://github.com/pdugan20/claudelint/blob/main/src/rules/mcp/mcp-codex-server-unknown-keys.ts)
- [Rule Tests](https://github.com/pdugan20/claudelint/blob/main/tests/rules/mcp/mcp-codex-server-unknown-keys.test.ts)

## Version

Available since: v0.15.0
