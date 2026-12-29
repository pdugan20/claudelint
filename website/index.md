---
layout: home
titleTemplate: The linter for Claude Code
description: Validate, optimize, and improve CLAUDE.md, skills, settings, hooks, and the rest of your Claude Code configuration.

hero:
  text: The linter for Claude Code
  tagline: Validate, optimize, and improve CLAUDE.md, skills, settings, hooks, and the rest of your Claude Code configuration.
  actions:
    - theme: brand
      text: Get Started
      link: /guide/getting-started
    - theme: alt
      text: View on GitHub
      link: https://github.com/pdugan20/claudelint
---

<!-- markdownlint-disable-next-line MD041 -->
<llm-only>

# claudelint

The linter for Claude Code. Validate CLAUDE.md, skills, settings, hooks, and the rest of your Claude Code configuration.

[Get Started](/guide/getting-started) · [View on GitHub](https://github.com/pdugan20/claudelint)

```bash
npm install --save-dev claude-code-lint
npx --no claudelint check-all --verbose
```

## What it catches

```text
claude-md (1 file)
  CLAUDE.md

skills (2 files)
  .claude/skills/deploy/SKILL.md
  .claude/skills/test-runner/SKILL.md

agents (1 file)
  .claude/agents/deploy-agent.md

Skipped (8):
  output-styles  no output styles
  lsp            no lsp.json
  settings       no settings.json
  hooks          no hooks.json
  mcp            no .mcp.json
  plugin         no plugin.json
  commands       no .claude/commands/
  approvals      no approvals.yml
Problems:

claude-md (32ms)

CLAUDE.md (1 error)
  3  error  npm script "format" is referenced but does not exist in package.json  claude-md-npm-script-not-found

skills (31ms)

.claude/skills/deploy/SKILL.md (2 warnings)
  3  warning  Description missing trigger phrases  skill-description-missing-trigger
  2  warning  Name "deploy" is too generic  skill-overly-generic-name

.claude/skills/test-runner/SKILL.md (1 warning)
  0  warning  Missing usage/instructions section  skill-body-missing-usage-section

agents (18ms)

.claude/agents/deploy-agent.md (1 error)
  0  error  Referenced skill not found: run-tests  agent-skills-not-found

Checked 4 files across 3 categories (claude-md, skills, agents) in 46ms.
5 problems (2 errors, 3 warnings)

Timing:
  claude-md  32ms
  skills     31ms
  agents     18ms
```

[Browse the rules](/rules/overview). The [Claude Code plugin](/integrations/claude-code-plugin) can restructure CLAUDE.md files, diagnose skills and walk you through fixes.

</llm-only>
