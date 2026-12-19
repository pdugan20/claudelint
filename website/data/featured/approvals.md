<!-- markdownlint-disable-file MD041 -->

[Browse all Approvals rules](/rules/overview#approvals)

<div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 280px), 1fr)); gap: 12px; margin: 16px 0;">

<RuleCard rule-id="approvals-invalid-classifier" description="Classifier def.yml must match the Claude Approvals definition format" category="Approvals" link="/rules/approvals/approvals-invalid-classifier" severity="error" :fixable="false" :configurable="false" :recommended="true" />

<RuleCard rule-id="approvals-invalid-policy" description=".claude/approvals.yml must match the Claude Approvals policy format" category="Approvals" link="/rules/approvals/approvals-invalid-policy" severity="error" :fixable="false" :configurable="false" :recommended="true" />

</div>

<llm-only>

- [`approvals-invalid-classifier`](/rules/approvals/approvals-invalid-classifier) — Severity: error · Recommended: error · Fixable: no · Configurable: no
- [`approvals-invalid-policy`](/rules/approvals/approvals-invalid-policy) — Severity: error · Recommended: error · Fixable: no · Configurable: no

</llm-only>
