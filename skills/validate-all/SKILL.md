---
name: validate-all
description: Runs every claudelint check on a Claude Code or Codex project. Use when user asks to "check everything", "run all validators", "full audit", "validate my entire project", or "what's wrong with my config". Validates CLAUDE.md and AGENTS.md files, skills, settings, hooks, MCP servers, and plugin manifests.
version: 1.1.2
argument-hint: "[flags]"
allowed-tools:
  - Bash(node "${CLAUDE_PLUGIN_ROOT}/.claude-plugin/scripts/claudelint.js" *)
---

# Validate a Claude Code or Codex Project

Runs `node "${CLAUDE_PLUGIN_ROOT}/.claude-plugin/scripts/claudelint.js" check-all` to validate all Claude Code and Codex project files including CLAUDE.md and AGENTS.md, skills, settings, hooks, MCP servers, and plugin manifests.

## Before You Run It

Check the instruction readers with `node "${CLAUDE_PLUGIN_ROOT}/.claude-plugin/scripts/claudelint.js" print-config --format table` when the project has a config. Without a config the default is Claude Code. To check Codex's instruction budget, `targets` must include `"codex"`. For a mixed project the value is `["claude-code", "codex"]`. Explain any gap and offer to update the existing config. Do not change it during a check.

Finding Codex hooks, MCP servers, plugin manifests or skill metadata does not prove that Codex instruction checks ran. Report the files checked, findings and any missing coverage, including zero files checked.

## Usage

Run the bundled launcher from the project directory. If the host leaves the plugin root unexpanded, use the absolute directory two levels above this skill’s `SKILL.md` directory. Use the exit code the tool reports. Do not append `echo $?` or chain other commands. If the package is missing, ask before installing it.

```bash
node "${CLAUDE_PLUGIN_ROOT}/.claude-plugin/scripts/claudelint.js" check-all $ARGUMENTS
```

## Options

Available flags:

- `--verbose` - Show detailed validation output
- `--warnings-as-errors` - Treat warnings as errors
- `--explain` - Show detailed explanations and fix suggestions
- `--format <format>` - Choose stylish (the default), json, compact, sarif, or github
- `--config <path>` - Path to custom config file
- `--color` / `--no-color` - Control color output

## Examples

### Example 1: Plugin won't load after changes

**User says**: "I just updated my CLAUDE.md and added a new skill, but now my plugin isn't loading"
**What happens**:

1. Skill runs `node "${CLAUDE_PLUGIN_ROOT}/.claude-plugin/scripts/claudelint.js" check-all`
2. Finds CLAUDE.md is over the 40,000-character limit that `claude-md-size` checks
3. Finds new skill has wrong capitalization in allowed-tools
4. Explains that the skill error stops it from loading, and the size warning means Claude may not see all of CLAUDE.md

**Result**: User identifies why plugin broke and fixes both issues

### Example 2: Pre-commit validation failed

**User says**: "My git pre-commit hook is failing but I don't know which validator is the problem"
**What happens**:

1. Skill runs `node "${CLAUDE_PLUGIN_ROOT}/.claude-plugin/scripts/claudelint.js" check-all --verbose`
2. Shows validate-mcp failed: invalid transport type "sse" (deprecated)
3. Shows validate-hooks passed, validate-skills passed, etc.
4. Points to specific .mcp.json file and line number

**Result**: User fixes the one failing validator (MCP config) and commit succeeds

### Example 3: After npm install, verify everything still works

**User says**: "I just upgraded claude-code-lint, make sure I didn't break anything"
**What happens**:

1. Skill runs `node "${CLAUDE_PLUGIN_ROOT}/.claude-plugin/scripts/claudelint.js" check-all`
2. Detects new rules flagging previously-allowed patterns
3. Shows deprecation warnings for old syntax
4. Suggests migration path for deprecated features

**Result**: User knows what needs updating after version upgrade

### Command Examples

Basic validation:

```bash
node "${CLAUDE_PLUGIN_ROOT}/.claude-plugin/scripts/claudelint.js" check-all
```

Verbose output with explanations:

```bash
node "${CLAUDE_PLUGIN_ROOT}/.claude-plugin/scripts/claudelint.js" check-all --verbose --explain
```

For JSON output in CI, run the installed package from the repository root after installing dev dependencies.

```bash
node ./node_modules/claude-code-lint/bin/claudelint check-all --format json
```

Use custom config:

```bash
node "${CLAUDE_PLUGIN_ROOT}/.claude-plugin/scripts/claudelint.js" check-all --config .claudelintrc.custom.json
```

Treat warnings as errors (strict mode):

```bash
node "${CLAUDE_PLUGIN_ROOT}/.claude-plugin/scripts/claudelint.js" check-all --warnings-as-errors
```

## Results

Use the [file reference](https://claudelint.com/guide/file-discovery) to compare detected files with the project layout. `check-all` normally exits 0 with warnings alone and 1 for errors or an exceeded warning limit. Report warnings even on success. If the command failed to run, report the diagnostic separately.

For troubleshooting, see [common issues](./references/common-issues.md). For customization, see [configuration](./references/configuration.md).

## See Also

- [validate-instructions](../validate-instructions/SKILL.md) - Check Claude Code and Codex instructions
- [validate-skills](../validate-skills/SKILL.md) - Validate only skills
- [validate-settings](../validate-settings/SKILL.md) - Validate only settings
- [format-agent-files](../format-agent-files/SKILL.md) - Format Claude files with prettier/markdownlint
