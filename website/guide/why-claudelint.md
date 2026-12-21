---
description: See how claudelint catches missing Claude Code imports and oversized Codex instruction chains before a session starts.
---

# Why claudelint?

A file can look right on its own and still leave Claude Code without the instructions you intended. claudelint checks the connections between your instructions, skills and settings.

## An import points to the old path

You move a testing guide to `docs/testing.md`. Your `CLAUDE.md` still says `@testing.md`. The [missing import check](/rules/claude-md/claude-md-import-missing) points to the line that needs updating.

## A hook points to a missing script

Your team renames `scripts/lint.sh`. The settings file is still valid JSON, but the hook tries to run the old filename. The [hook script check](/rules/hooks/hooks-missing-script) catches the stale path before the next session.

## A nested instruction file no longer fits

Your root `AGENTS.md` is 24 KiB. The one in `packages/web/` adds another 12 KiB. Both fit on their own. Together they exceed Codex’s default 32 KiB budget. [Select Codex](/guide/configuration#targets) to check [the combined size](/rules/claude-md/claude-md-codex-size).

## What else can I check?

[File discovery](/guide/file-discovery) lists the supported paths, from shared skills to Claude Code subagents and Codex hooks. The [rules index](/rules/overview) shows which checks the recommended preset enables. You can also opt in to team conventions or write a [custom rule](/development/custom-rules).

[Run your first check](/guide/getting-started) locally, then [use the same configuration in CI](/integrations/ci).
