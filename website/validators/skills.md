---
description: Validate Claude Code skill definitions for naming conventions, required fields, shell script security, and documentation quality with the Skills validator.
---

# Skills Validator

The Skills validator checks Claude Code skill definitions for correctness, security, documentation quality, and best practices.

## What It Checks

- SKILL.md frontmatter schema compliance
- Name and description fields
- Version format, when specified
- Shell scripts beside `SKILL.md` or in `scripts/`
- Referenced file existence
- Documentation quality (CHANGELOG, examples, README)
- Naming conventions

## Rules

<!--@include: ../data/featured/skills.md-->

## CLI Usage

```bash
npx --no claudelint validate-skills
npx --no claudelint validate-skills --verbose
```

## Plugin Skill

With the [claudelint plugin](/integrations/claude-code-plugin) installed, run `/claudelint:validate-skills` in Claude Code.

## See Also

- [Claude Code Skills](https://code.claude.com/docs/en/skills) - Official skills documentation
- [Configuration](/guide/configuration) - Customize rule severity
