<!-- markdownlint-disable-file MD041 -->

This validator includes 16 rules.

<div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 280px), 1fr)); gap: 12px; margin: 16px 0;">

<RuleCard rule-id="claude-md-size" description="Claude Code instruction files should stay below the per-file character limit" category="CLAUDE.md" link="/rules/claude-md/claude-md-size" severity="warning" :fixable="false" :configurable="true" :recommended="true" />

<RuleCard rule-id="claude-md-import-missing" description="Imported file does not exist" category="CLAUDE.md" link="/rules/claude-md/claude-md-import-missing" severity="error" :fixable="false" :configurable="false" :recommended="true" />

<RuleCard rule-id="claude-md-import-circular" description="Circular import detected between Claude.md files" category="CLAUDE.md" link="/rules/claude-md/claude-md-import-circular" severity="warning" :fixable="false" :configurable="false" :recommended="true" />

<RuleCard rule-id="claude-md-file-not-found" description="Specified CLAUDE.md file path does not exist" category="CLAUDE.md" link="/rules/claude-md/claude-md-file-not-found" severity="error" :fixable="false" :configurable="false" :recommended="true" />

</div>

<llm-only>

- [`claude-md-size`](/rules/claude-md/claude-md-size) — Severity: warn · Recommended: warn · Fixable: no · Configurable: yes
- [`claude-md-import-missing`](/rules/claude-md/claude-md-import-missing) — Severity: error · Recommended: error · Fixable: no · Configurable: no
- [`claude-md-import-circular`](/rules/claude-md/claude-md-import-circular) — Severity: warn · Recommended: warn · Fixable: no · Configurable: no
- [`claude-md-file-not-found`](/rules/claude-md/claude-md-file-not-found) — Severity: error · Recommended: error · Fixable: no · Configurable: no

</llm-only>
