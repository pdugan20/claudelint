---
description: Browse claudelint rules by category, severity and support for automatic fixes.
---

# Rules Reference

Browse every validation rule by category. Each rule page includes severity, examples of correct and incorrect usage, and how to fix violations.

## Featured Rules

<div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 280px), 1fr)); gap: 12px; margin: 16px 0;">

<RuleCard rule-id="claude-md-size" description="Claude Code instruction files should stay below the per-file character limit" category="CLAUDE.md" link="/rules/claude-md/claude-md-size" severity="warning" :fixable="false" :configurable="true" :recommended="true" />

<RuleCard rule-id="skill-dangerous-command" description="Skill script contains dangerous commands that could cause system damage" category="Skills" link="/rules/skills/skill-dangerous-command" severity="error" :fixable="false" :configurable="false" :recommended="true" />

<RuleCard rule-id="mcp-invalid-transport" description="MCP transport type must be one of the supported values" category="MCP" link="/rules/mcp/mcp-invalid-transport" severity="error" :fixable="false" :configurable="false" :recommended="true" />

<RuleCard rule-id="agent-body-too-short" description="Agent body content should meet minimum length requirements" category="Agents" link="/rules/agents/agent-body-too-short" severity="warning" :fixable="false" :configurable="true" :recommended="false" />

<RuleCard rule-id="plugin-invalid-marketplace-manifest" description="marketplace.json must conform to the marketplace schema" category="Plugin" link="/rules/plugin/plugin-invalid-marketplace-manifest" severity="error" :fixable="false" :configurable="false" :recommended="true" />

<RuleCard rule-id="skill-missing-shebang" description="Shell script lacks shebang line" category="Skills" link="/rules/skills/skill-missing-shebang" severity="warning" :fixable="true" :configurable="false" :recommended="false" />

</div>

<llm-only>

- [`claude-md-size`](/rules/claude-md/claude-md-size) — Severity: warn · Recommended: warn · Fixable: no · Configurable: yes
- [`skill-dangerous-command`](/rules/skills/skill-dangerous-command) — Severity: error · Recommended: error · Fixable: no · Configurable: no
- [`mcp-invalid-transport`](/rules/mcp/mcp-invalid-transport) — Severity: error · Recommended: error · Fixable: no · Configurable: no
- [`agent-body-too-short`](/rules/agents/agent-body-too-short) — Severity: warn · Recommended: off · Fixable: no · Configurable: yes
- [`plugin-invalid-marketplace-manifest`](/rules/plugin/plugin-invalid-marketplace-manifest) — Severity: error · Recommended: error · Fixable: no · Configurable: no
- [`skill-missing-shebang`](/rules/skills/skill-missing-shebang) — Severity: warn · Recommended: off · Fixable: yes · Configurable: no

</llm-only>

Browse the sidebar for the complete list of rules, or see the [Validators Overview](/validators/overview) for a summary of what each category checks.

## Severity Levels

- **Error** — Fails the check.
- **Warning** — Reports a finding. Use `--max-warnings` to set a limit.
- **Off** — Skips the rule.

Change [rule severity](/guide/configuration#rules) in your configuration.

## Auto-fixable Rules

[Preview fixes](/guide/auto-fix) before applying them.

```bash
npx --no claudelint check-all --fix-dry-run
npx --no claudelint check-all --fix
```

## See Also

- [Validators Overview](/validators/overview)
- [Custom Rules](/development/custom-rules)
- [CLI Reference](/guide/cli-reference)

<llm-only>

[CLAUDE.md](/validators/claude-md)

| Rule | Recommended | Severity | Fixable |
|---|---|---|---|
| [`claude-md-content-too-many-sections`](/rules/claude-md/claude-md-content-too-many-sections) | warn | warn | No |
| [`claude-md-file-not-found`](/rules/claude-md/claude-md-file-not-found) | error | error | No |
| [`claude-md-file-reference-invalid`](/rules/claude-md/claude-md-file-reference-invalid) | warn | warn | No |
| [`claude-md-filename-case-sensitive`](/rules/claude-md/claude-md-filename-case-sensitive) | error | error | No |
| [`claude-md-glob-pattern-backslash`](/rules/claude-md/claude-md-glob-pattern-backslash) | warn | warn | No |
| [`claude-md-glob-pattern-too-broad`](/rules/claude-md/claude-md-glob-pattern-too-broad) | warn | warn | No |
| [`claude-md-import-circular`](/rules/claude-md/claude-md-import-circular) | warn | warn | No |
| [`claude-md-import-depth-exceeded`](/rules/claude-md/claude-md-import-depth-exceeded) | error | error | No |
| [`claude-md-import-in-code-block`](/rules/claude-md/claude-md-import-in-code-block) | error | error | No |
| [`claude-md-import-missing`](/rules/claude-md/claude-md-import-missing) | error | error | No |
| [`claude-md-import-read-failed`](/rules/claude-md/claude-md-import-read-failed) | error | error | No |
| [`claude-md-npm-script-not-found`](/rules/claude-md/claude-md-npm-script-not-found) | error | error | No |
| [`claude-md-paths`](/rules/claude-md/claude-md-paths) | error | error | No |
| [`claude-md-rules-circular-symlink`](/rules/claude-md/claude-md-rules-circular-symlink) | error | error | No |
| [`claude-md-size`](/rules/claude-md/claude-md-size) | warn | warn | No |
| [`claude-md-codex-size`](/rules/claude-md/claude-md-codex-size) | warn | warn | No |

[Skills](/validators/skills)

| Rule | Recommended | Severity | Fixable |
|---|---|---|---|
| [`skill-agent`](/rules/skills/skill-agent) | error | error | No |
| [`skill-allowed-tools`](/rules/skills/skill-allowed-tools) | error | error | No |
| [`skill-allowed-tools-not-used`](/rules/skills/skill-allowed-tools-not-used) | off | warn | No |
| [`skill-arguments-without-hint`](/rules/skills/skill-arguments-without-hint) | off | warn | No |
| [`skill-body-long-code-block`](/rules/skills/skill-body-long-code-block) | off | warn | No |
| [`skill-body-missing-usage-section`](/rules/skills/skill-body-missing-usage-section) | off | warn | No |
| [`skill-body-too-long`](/rules/skills/skill-body-too-long) | off | warn | No |
| [`skill-body-word-count`](/rules/skills/skill-body-word-count) | off | warn | No |
| [`skill-command-path-not-found`](/rules/skills/skill-command-path-not-found) | off | warn | No |
| [`skill-context`](/rules/skills/skill-context) | error | error | No |
| [`skill-cross-reference-invalid`](/rules/skills/skill-cross-reference-invalid) | warn | warn | No |
| [`skill-dangerous-command`](/rules/skills/skill-dangerous-command) | error | error | No |
| [`skill-deep-nesting`](/rules/skills/skill-deep-nesting) | off | warn | No |
| [`skill-description`](/rules/skills/skill-description) | error | error | No |
| [`skill-description-max-length`](/rules/skills/skill-description-max-length) | off | warn | No |
| [`skill-description-missing-trigger`](/rules/skills/skill-description-missing-trigger) | off | warn | No |
| [`skill-description-quality`](/rules/skills/skill-description-quality) | off | warn | No |
| [`skill-eval-usage`](/rules/skills/skill-eval-usage) | warn | warn | No |
| [`skill-frontmatter-unknown-keys`](/rules/skills/skill-frontmatter-unknown-keys) | off | warn | No |
| [`skill-hardcoded-secrets`](/rules/skills/skill-hardcoded-secrets) | error | error | No |
| [`skill-mcp-tool-qualified-name`](/rules/skills/skill-mcp-tool-qualified-name) | off | warn | No |
| [`skill-missing-changelog`](/rules/skills/skill-missing-changelog) | off | warn | No |
| [`skill-missing-comments`](/rules/skills/skill-missing-comments) | off | off | No |
| [`skill-missing-examples`](/rules/skills/skill-missing-examples) | off | warn | No |
| [`skill-missing-shebang`](/rules/skills/skill-missing-shebang) | off | warn | Yes |
| [`skill-missing-version`](/rules/skills/skill-missing-version) | off | warn | No |
| [`skill-model`](/rules/skills/skill-model) | error | error | No |
| [`skill-name`](/rules/skills/skill-name) | error | error | No |
| [`skill-name-directory-mismatch`](/rules/skills/skill-name-directory-mismatch) | error | error | Yes |
| [`skill-naming-inconsistent`](/rules/skills/skill-naming-inconsistent) | off | warn | No |
| [`skill-npm-script-not-found`](/rules/skills/skill-npm-script-not-found) | error | error | No |
| [`skill-overly-generic-name`](/rules/skills/skill-overly-generic-name) | warn | warn | No |
| [`skill-path-traversal`](/rules/skills/skill-path-traversal) | warn | warn | No |
| [`skill-readme-forbidden`](/rules/skills/skill-readme-forbidden) | error | error | No |
| [`skill-reference-not-linked`](/rules/skills/skill-reference-not-linked) | warn | warn | Yes |
| [`skill-referenced-file-not-found`](/rules/skills/skill-referenced-file-not-found) | error | error | No |
| [`skill-shell-script-hardcoded-paths`](/rules/skills/skill-shell-script-hardcoded-paths) | off | warn | No |
| [`skill-shell-script-no-error-handling`](/rules/skills/skill-shell-script-no-error-handling) | off | warn | Yes |
| [`skill-side-effects-without-disable-model`](/rules/skills/skill-side-effects-without-disable-model) | off | warn | No |
| [`skill-tags`](/rules/skills/skill-tags) | error | error | No |
| [`skill-time-sensitive-content`](/rules/skills/skill-time-sensitive-content) | off | warn | No |
| [`skill-too-many-files`](/rules/skills/skill-too-many-files) | off | warn | No |
| [`skill-unknown-string-substitution`](/rules/skills/skill-unknown-string-substitution) | off | warn | No |
| [`skill-version`](/rules/skills/skill-version) | error | error | No |
| [`skill-xml-tags-anywhere`](/rules/skills/skill-xml-tags-anywhere) | off | error | No |
| [`skill-openai-yaml-invalid`](/rules/skills/skill-openai-yaml-invalid) | error | error | No |
| [`skill-openai-yaml-unknown-keys`](/rules/skills/skill-openai-yaml-unknown-keys) | warn | warn | No |

[Settings](/validators/settings)

| Rule | Recommended | Severity | Fixable |
|---|---|---|---|
| [`settings-file-path-not-found`](/rules/settings/settings-file-path-not-found) | warn | warn | No |
| [`settings-invalid-env-var`](/rules/settings/settings-invalid-env-var) | warn | warn | No |
| [`settings-invalid-permission`](/rules/settings/settings-invalid-permission) | error | error | No |
| [`settings-permission-empty-pattern`](/rules/settings/settings-permission-empty-pattern) | off | warn | No |
| [`settings-permission-invalid-rule`](/rules/settings/settings-permission-invalid-rule) | error | error | No |
| [`settings-subagent-status-line-deprecated`](/rules/settings/settings-subagent-status-line-deprecated) | warn | warn | No |

[Hooks](/validators/hooks)

| Rule | Recommended | Severity | Fixable |
|---|---|---|---|
| [`hooks-invalid-config`](/rules/hooks/hooks-invalid-config) | error | error | No |
| [`hooks-invalid-event`](/rules/hooks/hooks-invalid-event) | warn | warn | No |
| [`hooks-missing-script`](/rules/hooks/hooks-missing-script) | error | error | No |
| [`hooks-pre-skill-shell-command-unsupported-type`](/rules/hooks/hooks-pre-skill-shell-command-unsupported-type) | error | error | No |

[MCP](/validators/mcp)

| Rule | Recommended | Severity | Fixable |
|---|---|---|---|
| [`mcp-http-empty-url`](/rules/mcp/mcp-http-empty-url) | error | error | No |
| [`mcp-http-invalid-url`](/rules/mcp/mcp-http-invalid-url) | error | error | No |
| [`mcp-invalid-env-var`](/rules/mcp/mcp-invalid-env-var) | warn | warn | No |
| [`mcp-invalid-transport`](/rules/mcp/mcp-invalid-transport) | error | error | No |
| [`mcp-sse-empty-url`](/rules/mcp/mcp-sse-empty-url) | error | error | No |
| [`mcp-sse-invalid-url`](/rules/mcp/mcp-sse-invalid-url) | error | error | No |
| [`mcp-sse-transport-deprecated`](/rules/mcp/mcp-sse-transport-deprecated) | warn | warn | No |
| [`mcp-stdio-empty-command`](/rules/mcp/mcp-stdio-empty-command) | error | error | No |
| [`mcp-websocket-empty-url`](/rules/mcp/mcp-websocket-empty-url) | error | error | No |
| [`mcp-websocket-invalid-protocol`](/rules/mcp/mcp-websocket-invalid-protocol) | warn | warn | No |
| [`mcp-websocket-invalid-url`](/rules/mcp/mcp-websocket-invalid-url) | error | error | No |
| [`mcp-codex-server-invalid`](/rules/mcp/mcp-codex-server-invalid) | error | error | No |
| [`mcp-codex-server-unknown-keys`](/rules/mcp/mcp-codex-server-unknown-keys) | warn | warn | No |

[Plugin](/validators/plugin)

| Rule | Recommended | Severity | Fixable |
|---|---|---|---|
| [`plugin-commands-deprecated`](/rules/plugin/plugin-commands-deprecated) | warn | warn | No |
| [`plugin-components-wrong-location`](/rules/plugin/plugin-components-wrong-location) | warn | warn | No |
| [`plugin-dependency-not-allowlisted`](/rules/plugin/plugin-dependency-not-allowlisted) | error | error | No |
| [`plugin-dependency-string-with-marketplace`](/rules/plugin/plugin-dependency-string-with-marketplace) | error | error | No |
| [`plugin-description-required`](/rules/plugin/plugin-description-required) | warn | warn | No |
| [`plugin-engines-invalid-range`](/rules/plugin/plugin-engines-invalid-range) | error | error | No |
| [`plugin-hook-missing-plugin-root`](/rules/plugin/plugin-hook-missing-plugin-root) | error | error | No |
| [`plugin-invalid-marketplace-manifest`](/rules/plugin/plugin-invalid-marketplace-manifest) | error | error | No |
| [`plugin-invalid-version`](/rules/plugin/plugin-invalid-version) | warn | warn | No |
| [`plugin-json-wrong-location`](/rules/plugin/plugin-json-wrong-location) | error | error | No |
| [`plugin-manifest-mismatch`](/rules/plugin/plugin-manifest-mismatch) | error | error | No |
| [`plugin-marketplace-files-not-found`](/rules/plugin/plugin-marketplace-files-not-found) | warn | warn | No |
| [`plugin-missing-component-paths`](/rules/plugin/plugin-missing-component-paths) | warn | warn | No |
| [`plugin-missing-file`](/rules/plugin/plugin-missing-file) | error | error | No |
| [`plugin-name-required`](/rules/plugin/plugin-name-required) | error | error | No |
| [`plugin-portable-manifest-invalid`](/rules/plugin/plugin-portable-manifest-invalid) | error | error | No |
| [`plugin-portable-manifest-unknown-keys`](/rules/plugin/plugin-portable-manifest-unknown-keys) | warn | warn | No |
| [`plugin-settings-deprecated`](/rules/plugin/plugin-settings-deprecated) | warn | warn | No |
| [`plugin-version-required`](/rules/plugin/plugin-version-required) | warn | warn | No |
| [`plugin-codex-manifest-invalid`](/rules/plugin/plugin-codex-manifest-invalid) | error | error | No |
| [`plugin-codex-paths-invalid`](/rules/plugin/plugin-codex-paths-invalid) | error | error | No |

[Agents](/validators/agents)

| Rule | Recommended | Severity | Fixable |
|---|---|---|---|
| [`agent-body-too-short`](/rules/agents/agent-body-too-short) | off | warn | No |
| [`agent-description`](/rules/agents/agent-description) | error | error | No |
| [`agent-disallowed-tools`](/rules/agents/agent-disallowed-tools) | error | error | No |
| [`agent-events`](/rules/agents/agent-events) | off | off | No |
| [`agent-hooks`](/rules/agents/agent-hooks) | error | error | No |
| [`agent-hooks-invalid-schema`](/rules/agents/agent-hooks-invalid-schema) | off | off | No |
| [`agent-model`](/rules/agents/agent-model) | warn | warn | No |
| [`agent-name`](/rules/agents/agent-name) | error | error | No |
| [`agent-name-filename-mismatch`](/rules/agents/agent-name-filename-mismatch) | error | error | No |
| [`agent-skills`](/rules/agents/agent-skills) | error | error | No |
| [`agent-skills-not-found`](/rules/agents/agent-skills-not-found) | error | error | No |
| [`agent-tools`](/rules/agents/agent-tools) | error | error | No |

[LSP](/validators/lsp)

| Rule | Recommended | Severity | Fixable |
|---|---|---|---|
| [`lsp-command-bare-name`](/rules/lsp/lsp-command-bare-name) | off | warn | No |
| [`lsp-extension-missing-dot`](/rules/lsp/lsp-extension-missing-dot) | error | error | No |
| [`lsp-invalid-transport`](/rules/lsp/lsp-invalid-transport) | error | error | No |
| [`lsp-language-id-empty`](/rules/lsp/lsp-language-id-empty) | error | error | No |
| [`lsp-language-id-not-lowercase`](/rules/lsp/lsp-language-id-not-lowercase) | off | warn | No |
| [`lsp-server-name-too-short`](/rules/lsp/lsp-server-name-too-short) | off | warn | No |

[Output Styles](/validators/output-styles)

| Rule | Recommended | Severity | Fixable |
|---|---|---|---|
| [`output-style-body-too-short`](/rules/output-styles/output-style-body-too-short) | off | warn | No |
| [`output-style-description`](/rules/output-styles/output-style-description) | error | error | No |
| [`output-style-examples`](/rules/output-styles/output-style-examples) | off | off | No |
| [`output-style-missing-guidelines`](/rules/output-styles/output-style-missing-guidelines) | off | warn | No |
| [`output-style-name`](/rules/output-styles/output-style-name) | error | error | No |
| [`output-style-name-directory-mismatch`](/rules/output-styles/output-style-name-directory-mismatch) | off | error | No |

[Commands](/validators/commands)

| Rule | Recommended | Severity | Fixable |
|---|---|---|---|
| [`commands-deprecated-directory`](/rules/commands/commands-deprecated-directory) | warn | warn | No |

[Approvals](/validators/approvals)

| Rule | Recommended | Severity | Fixable |
|---|---|---|---|
| [`approvals-invalid-classifier`](/rules/approvals/approvals-invalid-classifier) | error | error | No |
| [`approvals-invalid-policy`](/rules/approvals/approvals-invalid-policy) | error | error | No |

</llm-only>
