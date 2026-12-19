---
description: "MCP SSE transport URL cannot be empty"
---

# mcp-sse-empty-url

<RuleHeader description="MCP SSE transport URL cannot be empty" severity="error" :fixable="false" :configurable="false" category="MCP" />

<llm-only>

Severity: error · Recommended: error · Fixable: no · Configurable: no

</llm-only>

[Claude Code MCP servers](/validators/mcp) · Enabled in recommended · [All rules in this category](/rules/overview#mcp)

## Rule Details

This rule checks that MCP servers configured with type "sse" include a url field that is present and non-empty. A missing or blank URL means Claude Code cannot connect to the SSE endpoint. Note that the SSE transport itself is deprecated in favor of HTTP; consider migrating to the http transport type.

### Incorrect

SSE server with an empty URL string

```json
{
  "mcpServers": {
    "remote": {
      "type": "sse",
      "url": ""
    }
  }
}
```

SSE server with the url field missing

```json
{
  "mcpServers": {
    "remote": {
      "type": "sse"
    }
  }
}
```

### Correct

SSE server with a valid URL

```json
{
  "mcpServers": {
    "remote": {
      "type": "sse",
      "url": "https://mcp.example.com/sse"
    }
  }
}
```

## How To Fix

Add a non-empty url field to the SSE server configuration. Consider migrating to the http transport type, as SSE is deprecated.

## Options

This rule does not have any configuration options.

## Configure this rule

To disable this rule, merge this [rule setting](/guide/configuration#rules) into your configuration. Keep your existing preset.

```json
{
  "extends": "claudelint:recommended",
  "rules": {
    "mcp-sse-empty-url": "off"
  }
}
```

## Related Rules

- [`mcp-sse-invalid-url`](/rules/mcp/mcp-sse-invalid-url)
- [`mcp-sse-transport-deprecated`](/rules/mcp/mcp-sse-transport-deprecated)

## Resources

- [Rule Implementation](https://github.com/pdugan20/claudelint/blob/main/src/rules/mcp/mcp-sse-empty-url.ts)
- [Rule Tests](https://github.com/pdugan20/claudelint/blob/main/tests/rules/mcp/mcp-sse-empty-url.test.ts)

## Version

Available since: v0.2.0
