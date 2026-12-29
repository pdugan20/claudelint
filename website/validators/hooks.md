---
description: Validate Claude Code hooks.json files for schema compliance, valid event names, hook types, script file existence, and matcher pattern syntax.
---

# Hooks Validator

**Claude Code** — Project hooks live in `.claude/settings.json` and `.claude/settings.local.json`. Plugins can bundle `hooks/hooks.json` or reference extra files in their manifest.

**Codex** — claudelint checks `.codex/hooks.json`, inline `[hooks]` in `.codex/config.toml` and plugin hooks. Codex-specific files are checked regardless of `targets`. A plugin with both manifests can share `hooks/hooks.json`. Its event names can come from either agent, and its handlers follow the Claude Code checks.

## What It Checks

- hooks.json schema validation
- Valid event names (PreToolUse, PostToolUse, SessionStart, etc.)
- Hook type correctness
- Script file existence
- Matcher pattern syntax

## Rules

<!--@include: ../data/featured/hooks.md-->

## CLI Usage

```bash
npx --no claudelint validate-hooks
npx --no claudelint validate-hooks --verbose
```

## Plugin Skill

With the [claudelint plugin](/integrations/claude-code-plugin) installed, run `/claudelint:validate-hooks` in Claude Code.

## See Also

- [Claude Code Hooks](https://code.claude.com/docs/en/hooks) - Official hooks documentation
- [Claude Code Hooks Integration](/integrations/hooks) - Using hooks with claudelint
