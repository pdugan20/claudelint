<!-- markdownlint-disable-file MD041 -->

[Browse all LSP rules](/rules/overview#lsp)

<div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 280px), 1fr)); gap: 12px; margin: 16px 0;">

<RuleCard rule-id="lsp-command-bare-name" description="LSP server commands should use explicit paths instead of bare names" category="LSP" link="/rules/lsp/lsp-command-bare-name" severity="warning" :fixable="false" :configurable="false" :recommended="false" />

<RuleCard rule-id="lsp-extension-missing-dot" description="LSP extension mappings must start with a dot" category="LSP" link="/rules/lsp/lsp-extension-missing-dot" severity="error" :fixable="false" :configurable="false" :recommended="true" />

<RuleCard rule-id="lsp-invalid-transport" description="LSP transport type must be &quot;stdio&quot; or &quot;socket&quot;" category="LSP" link="/rules/lsp/lsp-invalid-transport" severity="error" :fixable="false" :configurable="false" :recommended="true" />

<RuleCard rule-id="lsp-language-id-empty" description="LSP language IDs cannot be empty" category="LSP" link="/rules/lsp/lsp-language-id-empty" severity="error" :fixable="false" :configurable="false" :recommended="true" />

</div>

<llm-only>

- [`lsp-command-bare-name`](/rules/lsp/lsp-command-bare-name) — Severity: warn · Recommended: off · Fixable: no · Configurable: no
- [`lsp-extension-missing-dot`](/rules/lsp/lsp-extension-missing-dot) — Severity: error · Recommended: error · Fixable: no · Configurable: no
- [`lsp-invalid-transport`](/rules/lsp/lsp-invalid-transport) — Severity: error · Recommended: error · Fixable: no · Configurable: no
- [`lsp-language-id-empty`](/rules/lsp/lsp-language-id-empty) — Severity: error · Recommended: error · Fixable: no · Configurable: no

</llm-only>
