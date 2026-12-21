<!-- markdownlint-disable-file MD041 -->

This validator includes 13 rules.

<div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 280px), 1fr)); gap: 12px; margin: 16px 0;">

<RuleCard rule-id="mcp-invalid-transport" description="MCP transport type must be one of the supported values" category="MCP" link="/rules/mcp/mcp-invalid-transport" severity="error" :fixable="false" :configurable="false" :recommended="true" />

<RuleCard rule-id="mcp-stdio-empty-command" description="MCP stdio transport command cannot be empty" category="MCP" link="/rules/mcp/mcp-stdio-empty-command" severity="error" :fixable="false" :configurable="false" :recommended="true" />

<RuleCard rule-id="mcp-http-invalid-url" description="MCP HTTP transport URL must be valid" category="MCP" link="/rules/mcp/mcp-http-invalid-url" severity="error" :fixable="false" :configurable="false" :recommended="true" />

<RuleCard rule-id="mcp-invalid-env-var" description="Environment variables must use proper expansion syntax" category="MCP" link="/rules/mcp/mcp-invalid-env-var" severity="warning" :fixable="false" :configurable="true" :recommended="true" />

</div>

<llm-only>

- [`mcp-invalid-transport`](/rules/mcp/mcp-invalid-transport) — Severity: error · Recommended: error · Fixable: no · Configurable: no
- [`mcp-stdio-empty-command`](/rules/mcp/mcp-stdio-empty-command) — Severity: error · Recommended: error · Fixable: no · Configurable: no
- [`mcp-http-invalid-url`](/rules/mcp/mcp-http-invalid-url) — Severity: error · Recommended: error · Fixable: no · Configurable: no
- [`mcp-invalid-env-var`](/rules/mcp/mcp-invalid-env-var) — Severity: warn · Recommended: warn · Fixable: no · Configurable: yes

</llm-only>
