---
description: Validate .claude/settings.json files for schema compliance, permission rule syntax, environment variable names, and file path references with claudelint.
---

# Settings Validator

The Settings validator checks `.claude/settings.json` files for schema compliance, permission rules, and environment variable configuration.

## What It Checks

- JSON schema validation
- Permission rule syntax and validity
- Environment variable names
- File path references
- Tool name validity

## Rules

<!--@include: ../data/featured/settings.md-->

## CLI Usage

```bash
npx --no claudelint validate-settings
npx --no claudelint validate-settings --verbose
```

## Plugin Skill

With the [claudelint plugin](/integrations/claude-code-plugin) installed, run `/claudelint:validate-settings` in Claude Code.

## See Also

- [Claude Code Settings](https://code.claude.com/docs/en/settings) - Official settings documentation
- [Configuration](/guide/configuration) - Customize rule severity
