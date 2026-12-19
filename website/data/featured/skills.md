<!-- markdownlint-disable-file MD041 -->

[Browse all Skills rules](/rules/overview#skills)

<div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 280px), 1fr)); gap: 12px; margin: 16px 0;">

<RuleCard rule-id="skill-frontmatter-unknown-keys" description="Unknown key in SKILL.md frontmatter" category="Skills" link="/rules/skills/skill-frontmatter-unknown-keys" severity="warning" :fixable="false" :configurable="false" :recommended="false" />

<RuleCard rule-id="skill-missing-shebang" description="Shell script lacks shebang line" category="Skills" link="/rules/skills/skill-missing-shebang" severity="warning" :fixable="true" :configurable="false" :recommended="false" />

<RuleCard rule-id="skill-name-directory-mismatch" description="Skill name must match parent directory name" category="Skills" link="/rules/skills/skill-name-directory-mismatch" severity="error" :fixable="true" :configurable="false" :recommended="true" />

<RuleCard rule-id="skill-openai-yaml-invalid" description="A skill's agents/openai.yaml is invalid" category="Skills" link="/rules/skills/skill-openai-yaml-invalid" severity="error" :fixable="false" :configurable="false" :recommended="true" />

</div>

<llm-only>

- [`skill-frontmatter-unknown-keys`](/rules/skills/skill-frontmatter-unknown-keys) — Severity: warn · Recommended: off · Fixable: no · Configurable: no
- [`skill-missing-shebang`](/rules/skills/skill-missing-shebang) — Severity: warn · Recommended: off · Fixable: yes · Configurable: no
- [`skill-name-directory-mismatch`](/rules/skills/skill-name-directory-mismatch) — Severity: error · Recommended: error · Fixable: yes · Configurable: no
- [`skill-openai-yaml-invalid`](/rules/skills/skill-openai-yaml-invalid) — Severity: error · Recommended: error · Fixable: no · Configurable: no

</llm-only>
