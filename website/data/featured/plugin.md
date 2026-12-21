<!-- markdownlint-disable-file MD041 -->

This validator includes 21 rules.

<div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 280px), 1fr)); gap: 12px; margin: 16px 0;">

<RuleCard rule-id="plugin-name-required" description="Plugin name is required and cannot be empty" category="Plugin" link="/rules/plugin/plugin-name-required" severity="error" :fixable="false" :configurable="false" :recommended="true" />

<RuleCard rule-id="plugin-invalid-version" description="Plugin version should follow semantic versioning format" category="Plugin" link="/rules/plugin/plugin-invalid-version" severity="warning" :fixable="false" :configurable="false" :recommended="true" />

<RuleCard rule-id="plugin-missing-file" description="Files referenced in plugin.json must exist" category="Plugin" link="/rules/plugin/plugin-missing-file" severity="error" :fixable="false" :configurable="false" :recommended="true" />

<RuleCard rule-id="plugin-invalid-marketplace-manifest" description="marketplace.json must conform to the marketplace schema" category="Plugin" link="/rules/plugin/plugin-invalid-marketplace-manifest" severity="error" :fixable="false" :configurable="false" :recommended="true" />

</div>

<llm-only>

- [`plugin-name-required`](/rules/plugin/plugin-name-required) — Severity: error · Recommended: error · Fixable: no · Configurable: no
- [`plugin-invalid-version`](/rules/plugin/plugin-invalid-version) — Severity: warn · Recommended: warn · Fixable: no · Configurable: no
- [`plugin-missing-file`](/rules/plugin/plugin-missing-file) — Severity: error · Recommended: error · Fixable: no · Configurable: no
- [`plugin-invalid-marketplace-manifest`](/rules/plugin/plugin-invalid-marketplace-manifest) — Severity: error · Recommended: error · Fixable: no · Configurable: no

</llm-only>
