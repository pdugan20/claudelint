---
description: Validate Claude Code agent definitions for naming conventions, required fields, model configuration, tool references, and skill references with claudelint.
---

# Claude Code subagents

Check a subagent definition such as `.claude/agents/reviewer.md` or a plugin’s `agents/reviewer.md`. For instructions in `AGENTS.md`, use the [instructions validator](/validators/claude-md#agents-md).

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

## CLI usage

```bash
npx claudelint validate-agents
```

## See Also

- [Claude Code Sub-agents](https://code.claude.com/docs/en/sub-agents) - Official sub-agents documentation
- [Configuration](/guide/configuration) - Customize rule severity
