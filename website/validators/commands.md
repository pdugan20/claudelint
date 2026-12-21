---
description: Find Claude Code slash commands you can migrate to skills.
---

# Claude Code slash commands

Claude Code still loads existing commands from `.claude/commands/`.

## What it checks

The migration check flags command directories so you can decide when to move a command to a [skill](/validators/skills). A finding here does not mean that Claude Code rejected the command.

## Rules

<!--@include: ../data/featured/commands.md-->

## CLI usage

```bash
npx claudelint validate-commands
```

## See Also

- [How Claude Code loads skills and slash commands](https://code.claude.com/docs/en/skills)
- [Configuration](/guide/configuration) - Customize rule severity
