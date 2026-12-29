---
description: Learn why claudelint exists, what problems it solves in Claude Code projects, and how it catches silent misconfigurations before they cause failures.
---

# Why claudelint?

Claude Code projects depend on files that reference each other. claudelint catches broken references before you start a session.

## The Problem

### Configuration sprawl

A serious Claude Code setup quickly becomes a project inside your project. What starts as a single CLAUDE.md grows into a tree of interconnected files:

```text
.claude/
  settings.json
  settings.local.json
  rules/*.md
  skills/
    deploy/SKILL.md, deploy.sh
    test-runner/SKILL.md, run-tests.sh
    code-review/SKILL.md
  agents/
    reviewer.md
    planner.md
.mcp.json
.lsp.json
CLAUDE.md
```

Rename a skill and an agent can still refer to its old name. Move a script and a hook in `.claude/settings.json` can still point to its old path.

### No built-in guardrails

Each file can be valid on its own. A JSON parser won’t tell you that a hook script is missing or that a skill references a file you just moved.

## How claudelint Helps

Run the same check locally and [in CI](/integrations/ci) to catch issues in the change that introduced them.

```bash
npx --no claudelint check-all
```

## What It Catches

```text
CLAUDE.md (1 error)
  2  error  Imported file not found: testing.md  claude-md-import-missing

.claude/agents/deploy-agent.md (1 error)
  0  error  Referenced skill not found: run-tests  agent-skills-not-found
```

## Next Steps

- [Getting Started](/guide/getting-started)
- [Rules Reference](/rules/overview)
- [Auto-fix](/guide/auto-fix)
