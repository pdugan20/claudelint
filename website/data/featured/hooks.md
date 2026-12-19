<!-- markdownlint-disable-file MD041 -->

[Browse all Hooks rules](/rules/overview#hooks)

<div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 280px), 1fr)); gap: 12px; margin: 16px 0;">

<RuleCard rule-id="hooks-invalid-config" description="Hook configuration must be valid" category="Hooks" link="/rules/hooks/hooks-invalid-config" severity="error" :fixable="false" :configurable="false" :recommended="true" />

<RuleCard rule-id="hooks-invalid-event" description="Hook events must be valid event names" category="Hooks" link="/rules/hooks/hooks-invalid-event" severity="warning" :fixable="false" :configurable="false" :recommended="true" />

<RuleCard rule-id="hooks-missing-script" description="Hook scripts must reference existing files" category="Hooks" link="/rules/hooks/hooks-missing-script" severity="error" :fixable="false" :configurable="false" :recommended="true" />

</div>

<llm-only>

- [`hooks-invalid-config`](/rules/hooks/hooks-invalid-config) — Severity: error · Recommended: error · Fixable: no · Configurable: no
- [`hooks-invalid-event`](/rules/hooks/hooks-invalid-event) — Severity: warn · Recommended: warn · Fixable: no · Configurable: no
- [`hooks-missing-script`](/rules/hooks/hooks-missing-script) — Severity: error · Recommended: error · Fixable: no · Configurable: no

</llm-only>
