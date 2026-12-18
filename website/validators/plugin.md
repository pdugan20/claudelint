---
description: Validate Claude Code, Codex and Agent Plugins manifests for schema compliance, semantic versioning, required fields, component paths, and agreement between manifests.
---

# Plugin Validator

The Plugin validator checks plugin manifests for Claude Code (`.claude-plugin/plugin.json`), Codex (`.codex-plugin/plugin.json`) and the portable [Agent Plugins](https://agent-plugins.org/specification) format (a root `plugin.json`), plus `marketplace.json`.

## What It Checks

- plugin.json schema validation
- Semantic versioning format
- Required fields (name, version, description)
- Skill, agent, and hook references
- Component file existence
- Directory structure
- marketplace.json schema

## Portable and Codex Manifests

A plugin can also ship a portable manifest at its root and a Codex manifest at `.codex-plugin/plugin.json`. A root `plugin.json` counts as portable when its `$schema` is an `https://agent-plugins.org/schemas/` URL. Without one, it's treated as a misplaced Claude Code manifest. The Claude Code rules don't run on these formats. Their own rules do:

| Rule | Checks |
|---|---|
| [`plugin-portable-manifest-invalid`](/rules/plugin/plugin-portable-manifest-invalid) | The portable manifest against the Agent Plugins schema for the version its `$schema` names |
| [`plugin-portable-manifest-unknown-keys`](/rules/plugin/plugin-portable-manifest-unknown-keys) | Top-level keys that version doesn't define |
| [`plugin-codex-manifest-invalid`](/rules/plugin/plugin-codex-manifest-invalid) | Field types in `.codex-plugin/plugin.json` and `extensions["com.openai"]` |
| [`plugin-codex-paths-invalid`](/rules/plugin/plugin-codex-paths-invalid) | Codex paths start with `./`, stay inside the plugin and exist |
| [`plugin-manifest-mismatch`](/rules/plugin/plugin-manifest-mismatch) | All of a plugin's manifests agree on `name` and `version` |

## With claude plugin validate

Claude Code ships `claude plugin validate`, which reports what its plugin loader will reject. Run both on Claude Code plugins. Where they overlap, such as manifest schema errors and missing component paths, they agree. claudelint also checks things the loader accepts, such as hook scripts that don't exist, empty MCP URLs, a root `.lsp.json`, marketplace source folders and Codex and portable manifests. It also runs without the Claude Code CLI installed, for example in CI or on a machine that only uses Codex.

## Rules

This validator includes <RuleCount category="plugin" /> rules. See the [Plugin rules category](/rules/plugin/plugin-commands-deprecated) for the complete list.

<div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(280px, 1fr)); gap: 12px; margin: 16px 0;">

<RuleCard
  rule-id="plugin-name-required"
  description="Plugin manifest is missing the required name field"
  severity="error"
  category="Plugin"
  link="/rules/plugin/plugin-name-required"
/>

<RuleCard
  rule-id="plugin-invalid-version"
  description="Version string does not follow semantic versioning"
  severity="error"
  category="Plugin"
  link="/rules/plugin/plugin-invalid-version"
/>

<RuleCard
  rule-id="plugin-missing-file"
  description="Referenced component file does not exist"
  severity="error"
  category="Plugin"
  link="/rules/plugin/plugin-missing-file"
/>

<RuleCard
  rule-id="plugin-invalid-marketplace-manifest"
  description="Marketplace manifest has structural errors"
  severity="error"
  category="Plugin"
  link="/rules/plugin/plugin-invalid-marketplace-manifest"
/>

</div>

## CLI Usage

```bash
claudelint validate-plugin
claudelint validate-plugin --verbose
```

## Plugin Skill

If you have the [claudelint plugin](/integrations/claude-code-plugin) installed, you can run this validator inside Claude Code with `/validate-plugin` or by asking "Check my plugin manifest."

## See Also

- [Claude Code Plugins Reference](https://code.claude.com/docs/en/plugins-reference) - Official plugin documentation
- [Claude Code Plugin Integration](/integrations/claude-code-plugin) - Plugin usage guide
