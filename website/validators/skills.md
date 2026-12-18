---
description: Validate Claude Code skill definitions for naming conventions, required fields, shell script security, and documentation quality with the Skills validator.
---

# Skills Validator

The Skills validator checks Claude Code skill definitions for correctness, security, documentation quality, and best practices.

## What It Checks

- SKILL.md frontmatter schema compliance
- Required fields (name, description)
- Version format validation
- Shell script security (dangerous commands, eval usage) in scripts beside `SKILL.md` and anywhere under the skill's `scripts/` folder
- Referenced file existence
- Documentation quality (CHANGELOG, examples, README)
- Naming conventions
- `agents/openai.yaml` metadata for ChatGPT and Codex

## Agent Skills, Claude Code and Codex

Skills follow the [Agent Skills specification](https://agentskills.io/specification), which Claude Code, Codex and other clients share. Claude Code adds its own frontmatter fields, and Codex adds an optional `agents/openai.yaml` file. The checks follow those layers and the [`targets`](/guide/configuration#targets) in your configuration:

| Layer | What's checked | When |
|---|---|---|
| Agent Skills | `name`, `description`, `license`, `compatibility`, `metadata`, `allowed-tools` | Always |
| Claude Code | Fields such as `argument-hint`, `disable-model-invocation`, `model`, `context`, `hooks` and `paths` | Accepted when `targets` includes `"claude-code"`, the default. With only `"codex"`, [`skill-frontmatter-unknown-keys`](/rules/skills/skill-frontmatter-unknown-keys) reports them as fields Codex doesn't read |
| Codex | `agents/openai.yaml`: display metadata, `policy.allow_implicit_invocation` and `dependencies.tools` | Whenever the file exists. See [`skill-openai-yaml-invalid`](/rules/skills/skill-openai-yaml-invalid) and [`skill-openai-yaml-unknown-keys`](/rules/skills/skill-openai-yaml-unknown-keys) |

Skills are found in `.agents/skills/`, `.claude/skills/` and a plugin's `skills/` folder.

## Rules

This validator includes <RuleCount category="skills" /> rules. See the [Skills rules category](/rules/skills/skill-agent) for the complete list.

<div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(280px, 1fr)); gap: 12px; margin: 16px 0;">

<RuleCard
  rule-id="skill-dangerous-command"
  description="Skill contains potentially dangerous shell commands"
  severity="error"
  category="Skills"
  link="/rules/skills/skill-dangerous-command"
/>

<RuleCard
  rule-id="skill-missing-version"
  description="SKILL.md missing required version field in frontmatter"
  severity="warning"
  category="Skills"
  link="/rules/skills/skill-missing-version"
  :fixable="true"
/>

<RuleCard
  rule-id="skill-name"
  description="Skill name does not follow naming conventions"
  severity="error"
  category="Skills"
  link="/rules/skills/skill-name"
/>

<RuleCard
  rule-id="skill-missing-shebang"
  description="Shell script missing shebang line"
  severity="error"
  category="Skills"
  link="/rules/skills/skill-missing-shebang"
  :fixable="true"
/>

</div>

## CLI Usage

```bash
# Validate all skills
claudelint validate-skills

# Validate with auto-fix
claudelint validate-skills --fix

# Verbose output
claudelint validate-skills --verbose
```

## Plugin Skill

If you have the [claudelint plugin](/integrations/claude-code-plugin) installed, you can run this validator inside Claude Code with `/validate-skills` or by asking "Why is my skill not loading?"

## See Also

- [Claude Code Skills](https://code.claude.com/docs/en/skills) - Official skills documentation
- [Configuration](/guide/configuration) - Customize rule severity
