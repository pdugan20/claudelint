<!-- markdownlint-disable-file MD041 -->

[Browse all Settings rules](/rules/overview#settings)

<div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 280px), 1fr)); gap: 12px; margin: 16px 0;">

<RuleCard rule-id="settings-file-path-not-found" description="Referenced file path does not exist" category="Settings" link="/rules/settings/settings-file-path-not-found" severity="warning" :fixable="false" :configurable="false" :recommended="true" />

<RuleCard rule-id="settings-invalid-env-var" description="Environment variables must follow naming conventions" category="Settings" link="/rules/settings/settings-invalid-env-var" severity="warning" :fixable="false" :configurable="false" :recommended="true" />

<RuleCard rule-id="settings-invalid-permission" description="Permission rules must use valid tool names" category="Settings" link="/rules/settings/settings-invalid-permission" severity="error" :fixable="false" :configurable="false" :recommended="true" />

<RuleCard rule-id="settings-permission-invalid-rule" description="Permission rules must use valid Tool(pattern) syntax" category="Settings" link="/rules/settings/settings-permission-invalid-rule" severity="error" :fixable="false" :configurable="false" :recommended="true" />

</div>

<llm-only>

- [`settings-file-path-not-found`](/rules/settings/settings-file-path-not-found) — Severity: warn · Recommended: warn · Fixable: no · Configurable: no
- [`settings-invalid-env-var`](/rules/settings/settings-invalid-env-var) — Severity: warn · Recommended: warn · Fixable: no · Configurable: no
- [`settings-invalid-permission`](/rules/settings/settings-invalid-permission) — Severity: error · Recommended: error · Fixable: no · Configurable: no
- [`settings-permission-invalid-rule`](/rules/settings/settings-permission-invalid-rule) — Severity: error · Recommended: error · Fixable: no · Configurable: no

</llm-only>
