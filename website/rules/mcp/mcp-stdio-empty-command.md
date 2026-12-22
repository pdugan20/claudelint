---
description: "MCP stdio transport command cannot be empty"
---

# mcp-stdio-empty-command

<RuleHeader description="MCP stdio transport command cannot be empty" severity="error" :fixable="false" :configurable="false" category="MCP" />

<llm-only>

Severity: error · Recommended: error · Fixable: no · Configurable: no

</llm-only>

[Claude Code MCP servers](/validators/mcp) · Enabled in recommended

## Rule Details

A server in `.mcp.json` uses the stdio check when it declares `"type": "stdio"` or includes a `command` field. The command must be a string containing at least one non-whitespace character so Claude Code can start the server.

### Incorrect

Stdio server with an empty command

```json
{
  "mcpServers": {
    "my-server": {
      "type": "stdio",
      "command": ""
    }
  }
}
```

Stdio server missing the command field entirely

```json
{
  "mcpServers": {
    "my-server": {
      "type": "stdio",
      "args": ["--port", "3000"]
    }
  }
}
```

### Correct

Stdio server with a valid command

```json
{
  "mcpServers": {
    "my-server": {
      "command": "npx",
      "args": ["-y", "@modelcontextprotocol/server-filesystem"]
    }
  }
}
```

## How To Fix

Set `command` to the executable that starts the server, such as `node` or `npx`.

## Related Rules

- [`mcp-invalid-transport`](/rules/mcp/mcp-invalid-transport)
- [`mcp-invalid-env-var`](/rules/mcp/mcp-invalid-env-var)

## Resources

- [Rule Implementation](https://github.com/pdugan20/claudelint/blob/main/src/rules/mcp/mcp-stdio-empty-command.ts)
- [Rule Tests](https://github.com/pdugan20/claudelint/blob/main/tests/rules/mcp/mcp-stdio-empty-command.test.ts)

## Version

Available since: v0.2.0
