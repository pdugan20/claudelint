---
layout: home
titleTemplate: The linter for Claude Code
description: Catch broken imports, hooks, and skill references before you commit. Also works with Codex.

hero:
  text: "The linter for Claude\u00A0Code"
  tagline: Catch broken CLAUDE.md imports, misconfigured hooks, and missing skill dependencies before you commit.
  actions:
    - theme: brand
      text: Get started
      link: /guide/getting-started
    - theme: alt
      text: View on GitHub
      link: https://github.com/pdugan20/claudelint
---

<!-- markdownlint-disable-next-line MD041 -->
<llm-only>

# claudelint

The linter for Claude Code. Catch broken CLAUDE.md imports, misconfigured hooks, and missing skill dependencies before you commit.

Install with `npm install --save-dev claude-code-lint` and run `npx claudelint check-all` from your project root. Claude Code is the default. [Get started](/guide/getting-started) or [check an existing project with an agent](https://claudelint.com/setup-guide.md).

## What it catches

For example, `npx claudelint check-all` can find three broken paths in one run.

```text
claude-md (21ms)

CLAUDE.md (1 error)
  2  error  Imported file not found: testing.md  claude-md-import-missing

skills (16ms)

.claude/skills/deploy-staging/SKILL.md (1 error)
  10  error  Referenced file not found: checklist.md  skill-referenced-file-not-found

settings (13ms)

.claude/settings.json (1 error)
  0  error  Hook script not found: ./scripts/lint.sh  hooks-missing-script

Checked 3 files across 3 categories (claude-md, skills, settings) in 28ms.
3 problems (3 errors, 0 warnings)
```

If the testing guide moved to `docs/`, replace `@testing.md` with `@docs/testing.md` on line 2. Run `npx claudelint validate-claude-md` to verify that fix. Run the full check again after fixing the skill and hook.

- [Missing imports](/rules/claude-md/claude-md-import-missing) in CLAUDE.md, [missing files in skill links](/rules/skills/skill-referenced-file-not-found), and [missing hook scripts](/rules/hooks/hooks-missing-script).
- [Oversized instructions](/rules/claude-md/claude-md-size), circular imports, hardcoded secrets, and errors in subagents, MCP servers, and plugins.

[Install the Claude Code plugin](/integrations/claude-code-plugin#in-claude-code) to run `/claudelint:validate-instructions`, check a skill with `/claudelint:validate-skills`, or reorganize CLAUDE.md with `/claudelint:optimize-instructions`.

## Codex

[Enable the Codex target](/guide/configuration#targets) to check AGENTS.md on its own or alongside CLAUDE.md. The same CLI checks skills, hooks, MCP servers, and plugins.

Codex combines instructions from the project root to the working directory. For example, a 24 KiB AGENTS.md and a 12 KiB src/AGENTS.md total 36 KiB for work in src/. claudelint warns when they exceed the [default 32 KiB limit](/rules/claude-md/claude-md-codex-size).

[Install the plugin in Codex](/integrations/claude-code-plugin#in-codex) to run `$validate-instructions`.

## Reference

- [Find a supported file](/guide/file-discovery)
- [Look up a rule ID](/rules/overview)
- [Read the CLI reference](/guide/cli-reference)
- [Integrate with the Node.js API](/api/overview)
- [View on GitHub](https://github.com/pdugan20/claudelint)

</llm-only>
