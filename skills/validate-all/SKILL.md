---
name: validate-all
description: Runs every claudelint check on a Claude Code or Codex project. Use when user asks to "check everything", "run all validators", "full audit", "validate my entire project", or "what's wrong with my config". Validates CLAUDE.md and AGENTS.md files, skills, settings, hooks, MCP servers, and plugin manifests.
version: 1.1.0
argument-hint: "[flags]"
allowed-tools:
  - Bash(claudelint:*)
---

# Validate a Claude Code or Codex Project

Runs `claudelint check-all` to validate all Claude Code and Codex project files including CLAUDE.md and AGENTS.md, skills, settings, hooks, MCP servers, and plugin manifests.

## Before You Run It

claudelint checks only Claude Code's files unless the project's `targets` includes `"codex"`. When the project has an `AGENTS.md`, a `.codex/` folder or other Codex files, run `claudelint print-config --format table` and read its Targets first. No configuration file means Claude Code only. If the targets lack `"codex"`, tell the user that Codex's instruction files and limits won't be checked, and offer to add it to `.claudelintrc.json`:

```json
{ "targets": ["claude-code", "codex"] }
```

Don't report a clean result for Codex files until `targets` includes `"codex"`.

## Usage

```bash
claudelint check-all $ARGUMENTS
```

## Options

Available flags:

- `--verbose` - Show detailed validation output
- `--warnings-as-errors` - Treat warnings as errors
- `--explain` - Show detailed explanations and fix suggestions
- `--format <format>` - Output format: stylish, json, compact (default: stylish)
- `--config <path>` - Path to custom config file
- `--fast` - Fast mode: skip expensive checks
- `--color` / `--no-color` - Control color output

## Examples

### Example 1: Plugin won't load after changes

**User says**: "I just updated my CLAUDE.md and added a new skill, but now my plugin isn't loading"
**What happens**:

1. Skill runs `claudelint check-all`
2. Finds CLAUDE.md is over the 40,000-character limit that `claude-md-size` checks
3. Finds new skill has wrong capitalization in allowed-tools
4. Explains that the skill error stops it from loading, and the size warning means Claude may not see all of CLAUDE.md

**Result**: User identifies why plugin broke and fixes both issues

### Example 2: Pre-commit validation failed

**User says**: "My git pre-commit hook is failing but I don't know which validator is the problem"
**What happens**:

1. Skill runs `claudelint check-all --verbose`
2. Shows validate-mcp failed: invalid transport type "sse" (deprecated)
3. Shows validate-hooks passed, validate-skills passed, etc.
4. Points to specific .mcp.json file and line number

**Result**: User fixes the one failing validator (MCP config) and commit succeeds

### Example 3: After npm install, verify everything still works

**User says**: "I just upgraded claude-code-lint, make sure I didn't break anything"
**What happens**:

1. Skill runs `claudelint check-all`
2. Detects new rules flagging previously-allowed patterns
3. Shows deprecation warnings for old syntax
4. Suggests migration path for deprecated features

**Result**: User knows what needs updating after version upgrade

### Command Examples

Basic validation:

```bash
claudelint check-all
```

Verbose output with explanations:

```bash
claudelint check-all --verbose --explain
```

JSON output for CI/CD:

```bash
claudelint check-all --format json
```

Use custom config:

```bash
claudelint check-all --config .claudelintrc.custom.json
```

Treat warnings as errors (strict mode):

```bash
claudelint check-all --warnings-as-errors
```

## What Gets Validated

The validate skill checks:

1. **CLAUDE.md files** - File size, imports, frontmatter, sections
2. **Skills** - SKILL.md schema, naming, documentation, security
3. **Settings** - settings.json schema, permissions, environment variables
4. **Hooks** - hooks.json schema, events, commands
5. **MCP Servers** - .mcp.json schema, transport config, variables
6. **Plugins** - plugin.json schema, semantic versioning, references

## Exit Codes

- `0` - No errors or warnings
- `1` - Warnings found (or warnings treated as errors)
- `2` - Errors found or fatal error (invalid config, crash)

For troubleshooting, see [common issues](./references/common-issues.md). For customization, see [configuration](./references/configuration.md).

## See Also

- [validate-instructions](../validate-instructions/SKILL.md) - Validate only CLAUDE.md files
- [validate-skills](../validate-skills/SKILL.md) - Validate only skills
- [validate-settings](../validate-settings/SKILL.md) - Validate only settings
- [format-agent-files](../format-agent-files/SKILL.md) - Format Claude files with prettier/markdownlint
