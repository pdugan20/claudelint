---
description: Validate Claude Code agent definitions for naming conventions, required fields, model configuration, tool references, and skill references with claudelint.
---

# Agents Validator

The Agents validator checks Claude Code agent definitions for correctness, including names, descriptions, tools, and model configuration. For `AGENTS.md`, see [CLAUDE.md](/validators/claude-md#agents-md).

## What It Checks

- Agent frontmatter schema compliance
- Required fields (name, description)
- Name/filename consistency
- Tool references
- Model configuration
- Skill references
- Hook configuration
- Body content length

## Rules

<!--@include: ../data/featured/agents.md-->

## CLI Usage

```bash
npx --no claudelint validate-agents
npx --no claudelint validate-agents --verbose
```

## See Also

- [Claude Code Sub-agents](https://code.claude.com/docs/en/sub-agents) - Official sub-agents documentation
- [Configuration](/guide/configuration) - Customize rule severity
