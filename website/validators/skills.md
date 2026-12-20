---
description: Check SKILL.md, supporting scripts and optional agents/openai.yaml metadata for Claude Code and Codex.
---

# Skills

Use [`SKILL.md` frontmatter](/api/schemas/skills) to describe what a skill does and when to run it. The shared Agent Skills format requires `name` and `description`. Claude Code can fall back to a directory name and body text. Include both fields to share a skill across agents.

## What it checks

- Frontmatter, directory names and links to supporting files.
- Shell scripts beside `SKILL.md` and under `scripts/`.
- Codex display metadata and invocation policy in `agents/openai.yaml`.

A `version` field is optional. [Missing versions](/rules/skills/skill-missing-version) and [missing shebangs](/rules/skills/skill-missing-shebang) are opt-in conventions. Only the shebang check offers an automatic fix.

## Agent Skills, Claude Code and Codex

Skills follow the [Agent Skills specification](https://agentskills.io/specification), which Claude Code, Codex and other clients share. Claude Code adds its own frontmatter fields, and Codex adds an optional `agents/openai.yaml` file. The checks follow those layers and the [`targets`](/guide/configuration#targets) in your configuration:

| Layer | What's checked | When |
|---|---|---|
| Agent Skills | `name`, `description`, `license`, `compatibility`, `metadata`, `allowed-tools` | Always |
| Claude Code | Fields such as `argument-hint`, `disable-model-invocation`, `model`, `context`, `hooks` and `paths` | Accepted when `targets` includes `"claude-code"`, the default. With only `"codex"`, the optional rule [`skill-frontmatter-unknown-keys`](/rules/skills/skill-frontmatter-unknown-keys) reports them as fields Codex doesn't read |
| Codex | `agents/openai.yaml`: display metadata, `policy.allow_implicit_invocation` and `dependencies.tools` | Whenever the file exists. See [`skill-openai-yaml-invalid`](/rules/skills/skill-openai-yaml-invalid) and [`skill-openai-yaml-unknown-keys`](/rules/skills/skill-openai-yaml-unknown-keys) |

Skills are found in `.agents/skills/`, `.claude/skills/` and a plugin's `skills/` folder.

Save `SKILL.md` as UTF-8 without a byte-order mark so the opening `---` is at the start of the file. When `targets` includes `codex`, claudelint reports a leading mark on line 1 because Codex misses the header. The validator still checks the fields. Fixes to field values preserve the mark and the original line endings.

## Rules

<!--@include: ../data/featured/skills.md-->

## CLI usage

```bash
npx claudelint validate-skills
```

Add `--verbose` for more detail. To preview automatic fixes across the project, use [`check-all --fix-dry-run`](/guide/auto-fix).

## Plugin skill

With the [plugin](/integrations/claude-code-plugin) installed, use `/claudelint:validate-skills` in Claude Code or `$validate-skills` in Codex.

## See Also

- [Claude Code Skills](https://code.claude.com/docs/en/skills) - Official skills documentation
- [Configuration](/guide/configuration) - Customize rule severity
