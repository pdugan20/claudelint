---
description: Validate .claude/settings.json files for schema compliance, permission rule syntax, environment variable names, and file path references with claudelint.
---

# Claude Code settings

Check shared `.claude/settings.json` and local `.claude/settings.local.json` files, including [project hooks](/integrations/hooks). For Codex configuration, see [supported files](/guide/file-discovery).

## What It Checks

- JSON schema validation
- Permission rule syntax and validity
- Environment variable names
- File path references
- Tool name validity

## Rules

<!--@include: ../data/featured/settings.md-->

## CLI usage

```bash
npx claudelint validate-settings
```

Add `--verbose` for more detail. To preview automatic fixes across the project, use [`check-all --fix-dry-run`](/guide/auto-fix).

## Plugin skill

With the [plugin](/integrations/claude-code-plugin) installed, use `/claudelint:validate-settings` in Claude Code or `$validate-settings` in Codex.

## See Also

- [Claude Code Settings](https://code.claude.com/docs/en/settings) - Official settings documentation
- [Configuration](/guide/configuration) - Customize rule severity
