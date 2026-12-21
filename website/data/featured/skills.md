<!-- markdownlint-disable-file MD041 -->

This validator includes 45 rules.

<div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 280px), 1fr)); gap: 12px; margin: 16px 0;">

<RuleCard rule-id="skill-dangerous-command" description="Skill script contains dangerous commands that could cause system damage" category="Skills" link="/rules/skills/skill-dangerous-command" severity="error" :fixable="false" :configurable="false" :recommended="true" />

<RuleCard rule-id="skill-missing-version" description="Skill frontmatter lacks version field" category="Skills" link="/rules/skills/skill-missing-version" severity="warning" :fixable="false" :configurable="false" :recommended="false" />

<RuleCard rule-id="skill-name" description="Skill name must be lowercase-with-hyphens, under 64 characters, with no XML tags or reserved words" category="Skills" link="/rules/skills/skill-name" severity="error" :fixable="false" :configurable="false" :recommended="true" />

<RuleCard rule-id="skill-missing-shebang" description="Shell script lacks shebang line" category="Skills" link="/rules/skills/skill-missing-shebang" severity="warning" :fixable="true" :configurable="false" :recommended="false" />

</div>

<llm-only>

- [`skill-dangerous-command`](/rules/skills/skill-dangerous-command) — Severity: error · Recommended: error · Fixable: no · Configurable: no
- [`skill-missing-version`](/rules/skills/skill-missing-version) — Severity: warn · Recommended: off · Fixable: no · Configurable: no
- [`skill-name`](/rules/skills/skill-name) — Severity: error · Recommended: error · Fixable: no · Configurable: no
- [`skill-missing-shebang`](/rules/skills/skill-missing-shebang) — Severity: warn · Recommended: off · Fixable: yes · Configurable: no

</llm-only>
