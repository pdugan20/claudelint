---
description: Find Claude Code slash commands you can migrate to skills.
---

# Commands Validator

Claude Code still loads existing commands from `.claude/commands/`.

## What It Checks

The migration check flags command directories so you can decide when to move a command to a [skill](/validators/skills). A finding here does not mean that Claude Code rejected the command.

## Rules

<!--@include: ../data/featured/commands.md-->

## CLI Usage

```bash
npx --no claudelint validate-commands
npx --no claudelint validate-commands --verbose
```

## See Also

- [How Claude Code loads skills and slash commands](https://code.claude.com/docs/en/skills)
- [Configuration](/guide/configuration) - Customize rule severity
