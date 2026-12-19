<!-- markdownlint-disable-file MD041 -->

[Browse all CLAUDE.md and AGENTS.md rules](/rules/overview#claude-md)

<div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 280px), 1fr)); gap: 12px; margin: 16px 0;">

<RuleCard rule-id="claude-md-codex-size" description="Project instructions Codex reads here are over its combined size limit" category="CLAUDE.md and AGENTS.md" link="/rules/claude-md/claude-md-codex-size" severity="warning" :fixable="false" :configurable="true" :recommended="true" />

<RuleCard rule-id="claude-md-import-circular" description="Circular import detected between Claude.md files" category="CLAUDE.md and AGENTS.md" link="/rules/claude-md/claude-md-import-circular" severity="warning" :fixable="false" :configurable="false" :recommended="true" />

<RuleCard rule-id="claude-md-import-missing" description="Imported file does not exist" category="CLAUDE.md and AGENTS.md" link="/rules/claude-md/claude-md-import-missing" severity="error" :fixable="false" :configurable="false" :recommended="true" />

<RuleCard rule-id="claude-md-size" description="Instruction file is over Claude Code's per-file size limit" category="CLAUDE.md and AGENTS.md" link="/rules/claude-md/claude-md-size" severity="warning" :fixable="false" :configurable="true" :recommended="true" />

</div>

<llm-only>

- [`claude-md-codex-size`](/rules/claude-md/claude-md-codex-size) — Severity: warn · Recommended: warn · Fixable: no · Configurable: yes
- [`claude-md-import-circular`](/rules/claude-md/claude-md-import-circular) — Severity: warn · Recommended: warn · Fixable: no · Configurable: no
- [`claude-md-import-missing`](/rules/claude-md/claude-md-import-missing) — Severity: error · Recommended: error · Fixable: no · Configurable: no
- [`claude-md-size`](/rules/claude-md/claude-md-size) — Severity: warn · Recommended: warn · Fixable: no · Configurable: yes

</llm-only>
