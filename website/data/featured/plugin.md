<!-- markdownlint-disable-file MD041 -->

[Browse all Plugin rules](/rules/overview#plugin)

<div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 280px), 1fr)); gap: 12px; margin: 16px 0;">

<RuleCard rule-id="plugin-codex-paths-invalid" description="A path in a plugin's Codex settings does not start with ./, leaves the plugin or is missing" category="Plugin" link="/rules/plugin/plugin-codex-paths-invalid" severity="error" :fixable="false" :configurable="false" :recommended="true" />

<RuleCard rule-id="plugin-invalid-version" description="Plugin version should follow semantic versioning format" category="Plugin" link="/rules/plugin/plugin-invalid-version" severity="warning" :fixable="false" :configurable="false" :recommended="true" />

<RuleCard rule-id="plugin-manifest-mismatch" description="A plugin's manifests disagree on its name or version" category="Plugin" link="/rules/plugin/plugin-manifest-mismatch" severity="error" :fixable="false" :configurable="false" :recommended="true" />

<RuleCard rule-id="plugin-name-required" description="Plugin name is required and cannot be empty" category="Plugin" link="/rules/plugin/plugin-name-required" severity="error" :fixable="false" :configurable="false" :recommended="true" />

</div>

<llm-only>

- [`plugin-codex-paths-invalid`](/rules/plugin/plugin-codex-paths-invalid) — Severity: error · Recommended: error · Fixable: no · Configurable: no
- [`plugin-invalid-version`](/rules/plugin/plugin-invalid-version) — Severity: warn · Recommended: warn · Fixable: no · Configurable: no
- [`plugin-manifest-mismatch`](/rules/plugin/plugin-manifest-mismatch) — Severity: error · Recommended: error · Fixable: no · Configurable: no
- [`plugin-name-required`](/rules/plugin/plugin-name-required) — Severity: error · Recommended: error · Fixable: no · Configurable: no

</llm-only>
