---
description: "MCP HTTP transport URL cannot be empty"
---

# mcp-http-empty-url

<RuleHeader description="MCP HTTP transport URL cannot be empty" severity="error" :fixable="false" :configurable="false" category="MCP" />

<llm-only>

Severity: error · Recommended: error · Fixable: no · Configurable: no

</llm-only>

[Claude Code MCP servers](/validators/mcp) · Enabled in recommended

## Rule Details

Servers with type "http" or "streamable-http" need a non-empty url field. Claude Code uses that URL to connect to the remote MCP server.

### Incorrect

HTTP server with an empty URL string

```json
{
  "mcpServers": {
    "remote": {
      "type": "http",
      "url": ""
    }
  }
}
```

HTTP server with the url field missing entirely

```json
{
  "mcpServers": {
    "remote": {
      "type": "http"
    }
  }
}
```

### Correct

HTTP server with a valid URL

```json
{
  "mcpServers": {
    "remote": {
      "type": "http",
      "url": "https://mcp.example.com/api"
    }
  }
}
```

## How To Fix

Add a non-empty url field to the MCP server configuration. The URL should be a fully qualified address including the scheme (http:// or https://).

## Related Rules

- [`mcp-http-invalid-url`](/rules/mcp/mcp-http-invalid-url)

## Resources

- [Rule Implementation](https://github.com/pdugan20/claudelint/blob/main/src/rules/mcp/mcp-http-empty-url.ts)
- [Rule Tests](https://github.com/pdugan20/claudelint/blob/main/tests/rules/mcp/mcp-http-empty-url.test.ts)

## Version

Available since: v0.2.0
