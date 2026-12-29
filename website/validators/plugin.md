---
description: Validate Claude Code plugin.json manifest files for schema compliance, semantic versioning, required fields, and component file references with claudelint.
---

# Plugin Validator

The Plugin validator checks `.claude-plugin/plugin.json` manifest files for schema compliance, versioning, and component references.

## What It Checks

- plugin.json schema validation
- Semantic versioning format
- Required `name` and optional `version` and `description` fields
- Skill, agent, and hook references
- Component file existence
- Directory structure
- marketplace.json schema

## Rules

<!--@include: ../data/featured/plugin.md-->

## CLI Usage

```bash
npx --no claudelint validate-plugin
npx --no claudelint validate-plugin --verbose
```

## Plugin Skill

With the [claudelint plugin](/integrations/claude-code-plugin) installed, run `/claudelint:validate-plugin` in Claude Code.

## See Also

- [Claude Code plugin manifest reference](https://code.claude.com/docs/en/plugins/manifest-reference)
- [Install the Claude Code plugin](/integrations/claude-code-plugin)
