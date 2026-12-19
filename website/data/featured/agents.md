<!-- markdownlint-disable-file MD041 -->

[Browse all Claude Code subagents rules](/rules/overview#agents)

<div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 280px), 1fr)); gap: 12px; margin: 16px 0;">

<RuleCard rule-id="agent-body-too-short" description="Agent body content should meet minimum length requirements" category="Claude Code subagents" link="/rules/agents/agent-body-too-short" severity="warning" :fixable="false" :configurable="true" :recommended="false" />

<RuleCard rule-id="agent-name" description="Agent name must be lowercase-with-hyphens, under 64 characters, with no XML tags" category="Claude Code subagents" link="/rules/agents/agent-name" severity="error" :fixable="false" :configurable="false" :recommended="true" />

<RuleCard rule-id="agent-name-filename-mismatch" description="Agent name must match filename" category="Claude Code subagents" link="/rules/agents/agent-name-filename-mismatch" severity="error" :fixable="false" :configurable="false" :recommended="true" />

<RuleCard rule-id="agent-skills-not-found" description="Referenced skill does not exist in .claude/skills directory" category="Claude Code subagents" link="/rules/agents/agent-skills-not-found" severity="error" :fixable="false" :configurable="false" :recommended="true" />

</div>

<llm-only>

- [`agent-body-too-short`](/rules/agents/agent-body-too-short) — Severity: warn · Recommended: off · Fixable: no · Configurable: yes
- [`agent-name`](/rules/agents/agent-name) — Severity: error · Recommended: error · Fixable: no · Configurable: no
- [`agent-name-filename-mismatch`](/rules/agents/agent-name-filename-mismatch) — Severity: error · Recommended: error · Fixable: no · Configurable: no
- [`agent-skills-not-found`](/rules/agents/agent-skills-not-found) — Severity: error · Recommended: error · Fixable: no · Configurable: no

</llm-only>
