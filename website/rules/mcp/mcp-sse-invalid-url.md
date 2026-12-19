---
description: "MCP SSE transport URL must be valid"
---

# mcp-sse-invalid-url

<RuleHeader description="MCP SSE transport URL must be valid" severity="error" :fixable="false" :configurable="false" category="MCP" />

<llm-only>

Severity: error · Recommended: error · Fixable: no · Configurable: no

</llm-only>

[Claude Code MCP servers](/validators/mcp) · Enabled in recommended · [All rules in this category](/rules/overview#mcp)

## Rule Details

This rule checks that the url field of MCP servers with type "sse" is a valid URL by attempting to parse it with the URL constructor. URLs containing variable expansions (${ or $) are skipped since they are resolved at runtime. An invalid URL will prevent Claude Code from connecting to the remote MCP server.

### Incorrect

SSE server with a malformed URL

```json
{
  "mcpServers": {
    "remote": {
      "type": "sse",
      "url": "not-a-valid-url"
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

SSE server with a variable-expanded URL (skipped)

```json
{
  "mcpServers": {
    "remote": {
      "type": "sse",
      "url": "${MCP_SSE_URL}"
    }
  }
}
```

## How To Fix

Provide a fully qualified URL including the scheme (http:// or https://). Ensure the URL is well-formed and reachable from the environment where Claude Code runs.

## Options

This rule does not have any configuration options.

## Configure this rule

To disable this rule, merge this [rule setting](/guide/configuration#rules) into your configuration. Keep your existing preset.

```json
{
  "extends": "claudelint:recommended",
  "rules": {
    "mcp-sse-invalid-url": "off"
  }
}
```

## Related Rules

- [`mcp-sse-empty-url`](/rules/mcp/mcp-sse-empty-url)
- [`mcp-sse-transport-deprecated`](/rules/mcp/mcp-sse-transport-deprecated)

## Resources

- [Rule Implementation](https://github.com/pdugan20/claudelint/blob/main/src/rules/mcp/mcp-sse-invalid-url.ts)
- [Rule Tests](https://github.com/pdugan20/claudelint/blob/main/tests/rules/mcp/mcp-sse-invalid-url.test.ts)

## Version

Available since: v0.2.0
