---
description: Complete reference for all claudelint CLI commands, flags, options, exit codes, and usage examples including check-all, init, explain, and more.
---

# CLI Reference

Run commands from the project root. For a local install, use `npx --no claudelint`.

The npm package is `claude-code-lint`, and `claudelint` is the command it installs. Keep `--no`, which makes `npx` stop if claudelint isn't installed. Without it, `npx` would try to download a different package named `claudelint`.

To use a flag without a command, run `npm exec --no -- claudelint --version`. After `npx --no`, npm reads that flag as its own.

## Table of Contents

- [Primary Commands](#primary-commands)
  - [check-all](#check-all) - Run all validators (main command)
  - [init](#init) - Initialize configuration
- [Config Management](#config-management)
  - [print-config](#print-config) - View resolved configuration
  - [resolve-config](#resolve-config) - Config for specific file
  - [validate-config](#validate-config) - Validate config file
- [Rule Management](#rule-management)
  - [list-rules](#list-rules) - Browse available rules
  - [explain](#explain) - Full documentation for a rule
- [Deprecation Management](#deprecation-management)
  - [check-deprecated](#check-deprecated) - Check for deprecated rules
  - [migrate](#migrate) - Migrate deprecated rules
- [Cache Management](#cache-management)
  - [cache-clear](#cache-clear) - Clear validation cache
- [Individual Validators](#individual-validators) - Run specific validators
- [Formatting](#formatting)
  - [format](#format) - Format files
- [Development](#development)
  - [watch](#watch) - Watch for changes and re-validate
  - [install-plugin](#install-plugin) - Plugin installation guide
- [Exit Codes](#exit-codes)

## Primary Commands

### check-all

Run all validators. `claudelint` defaults to `claudelint check-all`. The summary counts each path once.

**Usage:**

```bash
# These are equivalent:
claudelint
claudelint check-all [options]
```

**Options:**

| Option | Description | Default |
|--------|-------------|---------|
| `--cwd <path>` | Run as if claudelint was started in this directory | Current directory |
| `-v, --verbose` | Show detailed output including skipped validators and timing | `false` |
| `-q, --quiet` | Hide warning details in all report formats and saved files. Warning limits still apply | `false` |
| `--format <format>` | Output format: `stylish`, `json`, `compact`, `sarif`, or `github` | `stylish` |
| `--config <path>` | Path to custom config file | Auto-detect |
| `--no-config` | Disable configuration file loading | - |
| `--preset <name>` | Built-in preset when no config file: `recommended`, `strict`, or `all` | `recommended` |
| `--strict` | Fail on errors or warnings | `false` |
| `--max-warnings <number>` | Fail above this integer count. Use `0` for no warnings or `-1` for unlimited warnings | Unlimited |
| `--no-collapse` | Show all issues without collapsing repeated rules | `false` |
| `--warnings-as-errors` | Treat all warnings as errors | `false` |
| `--explain` | Explain findings and suggest fixes | `false` |
| `--fix` | Automatically fix problems | `false` |
| `--fix-dry-run` | Preview fixes without applying them | `false` |
| `--fix-type <type>` | Fix `errors`, `warnings`, or `all` | `all` |
| `--cache` | Enable validation caching | `true` |
| `--no-cache` | Disable validation caching | - |
| `--cache-location <path>` | Cache directory location | `.claudelint-cache` |
| `--color` | Force color output | Auto-detect |
| `--no-color` | Disable color output | - |
| `--debug-config` | Show configuration loading debug info | `false` |
| `--show-docs-url` | Show documentation URLs for rules | `false` |
| `--no-custom-rules` | Skip project rule modules and bypass the cache. Configured rule IDs must be built in. See [startup checks](/integrations/hooks#quick-setup) | `false` |
| `--no-deprecated-warnings` | Suppress warnings about deprecated rules | `false` |
| `--error-on-deprecated` | Treat usage of deprecated rules as errors | `false` |
| `--timing` | Show per-validator timing breakdown | `false` |
| `--allow-empty-input` | Suppress the message when no files are found | `false` |
| `-o, --output-file <path>` | Save this run’s report as well as printing it, including on a lint failure or an empty selection. A fatal configuration or file selection error replaces the saved report with the error | - |
| `--ignore-pattern <pattern>` | Additional pattern to ignore (repeatable) | - |
| `--no-ignore` | Disable ignore file and pattern processing | `false` |
| `--rule <rule:severity>` | Override rule severity from CLI (repeatable) | - |
| `--cache-strategy <strategy>` | Compare file metadata or [hash file contents](/development/internals#caching) with `content` | `metadata` |
| `--changed` | Only check files with uncommitted git changes | `false` |
| `--since <ref>` | Only check files changed since a git ref (branch, tag, or SHA) | - |
| `--stdin` | Read input from stdin instead of files | `false` |
| `--stdin-filename <path>` | Use this path to select validators and apply ignore patterns to stdin | - |
| `--workspace <name>` | Select one package by directory name or path relative to the workspace root | - |
| `--workspaces` | Validate all workspace packages | `false` |

If `--cwd` fails, `--output-file` resolves relative to the directory you started in.

[SARIF](/integrations/sarif) paths are relative to `GITHUB_WORKSPACE` or the working directory. Files outside that root use absolute URIs.

`--changed` includes staged, unstaged and untracked files. Use `--since <ref>` for commits from the merge base to `HEAD`. Both work in subdirectories and workspaces.

- Changes anywhere in a skill directory include the skill.
- Deleted files are skipped. If you delete an imported file, a scoped run can miss the error in its unchanged importer. Run `claudelint check-all` in CI.

**Examples:**

```bash
# Basic validation
claudelint check-all

# Verbose with explanations and timing
claudelint check-all --verbose --explain --timing

# CI mode: JSON output, strict, fail on any warnings
claudelint check-all --format json --strict --max-warnings 0

# GitHub Actions annotations
claudelint check-all --format github

# Preview auto-fixes, then apply
claudelint check-all --fix-dry-run
claudelint check-all --fix

# Only check uncommitted changes
claudelint check-all --changed

# Only check files changed since a branch
claudelint check-all --since main

# Lint a different project
claudelint check-all --cwd /path/to/project

# Run all rules without a config file
claudelint check-all --preset all

# Override rule severity from CLI
claudelint check-all --rule skill-name:error --rule claude-md-size:off

# Validate from stdin (editor integration)
cat CLAUDE.md | claudelint check-all --stdin --stdin-filename CLAUDE.md
```

See [Exit Codes](#exit-codes) for return values.

### init

Run `claudelint init` to create `.claudelintrc.json` and `.claudelintignore`, with optional [npm scripts](/integrations/npm-scripts). Use `--yes` for the recommended defaults.

| Option | Effect |
|---|---|
| `-y, --yes` | Skip prompts |
| `--preset <name>` | Choose `recommended`, `strict` or `all` for full setup with `--yes` |
| `--hooks` | Run built-in rules when Claude Code starts |
| `--force` | Overwrite the existing `.claudelintrc.json` during full setup |

```bash
# New project with the strict preset
claudelint init --yes --preset strict
```

`init --yes --hooks` adds the [startup hook](/integrations/hooks#quick-setup) to `.claude/settings.json`. Adding `--preset` runs full setup.

## Config Management

### print-config

Inspect [targets](/guide/configuration#targets) with `--format table`. Without a configuration file, `print-config` exits 1 and linting uses defaults.

**Usage:**

```bash
claudelint print-config [options]
```

**Options:**

| Option | Description | Default |
|--------|-------------|---------|
| `--format <format>` | Output format: `json` or `table` | `json` |
| `--config <path>` | Path to config file to print | Auto-detect |

**Examples:**

```bash
# Print config as JSON
claudelint print-config

# Print config as table
claudelint print-config --format table

# Print specific config file
claudelint print-config --config custom.json
```

### resolve-config

Show a file’s effective settings after inheritance and overrides. Defaults to `recommended` without a config.

**Usage:**

```bash
claudelint resolve-config <file> [options]
```

**Arguments:**

- `<file>` - Path to the file to resolve config for

**Options:**

| Option | Description | Default |
|--------|-------------|---------|
| `--format <format>` | Output format: `json` or `table` | `json` |
| `--config <path>` | Path to config file | Auto-detect |
| `--custom-rules` | Load project rule modules from the config directory. Use only with trusted projects | `false` |

**Examples:**

```bash
# Resolve config for CLAUDE.md
claudelint resolve-config .claude/CLAUDE.md

# Resolve config for a skill
claudelint resolve-config .claude/skills/test/test.sh

# Table format
claudelint resolve-config .claude/CLAUDE.md --format table
```

### validate-config

Check a configuration file for unknown rules, invalid options and schema violations.

**Usage:**

```bash
claudelint validate-config [options]
```

**Options:**

| Option | Description | Default |
|--------|-------------|---------|
| `--config <path>` | Path to config file to validate | Auto-detect |
| `--custom-rules` | Load project rule modules from the config directory. Use only with trusted projects | `false` |

**Examples:**

```bash
# Validate default config
claudelint validate-config

# Validate specific config
claudelint validate-config --config custom.json
```

## Rule Management

### list-rules

List all available validation rules with their metadata (severity, category, fixable status).

**Usage:**

```bash
claudelint list-rules [options]
```

**Options:**

| Option | Description | Default |
|--------|-------------|---------|
| `--category <category>` | Exact category name from `list-rules`, such as `CLAUDE.md`, `OutputStyles` or `Approvals` | All |
| `--fixable` | Show only rules that support auto-fix | `false` |
| `--format <format>` | Output format: `table` or `json` | `table` |

**Examples:**

```bash
# List all rules
claudelint list-rules

# List only Skills rules
claudelint list-rules --category Skills

# List only fixable rules
claudelint list-rules --fixable

# Combine filters
claudelint list-rules --category Skills --fixable

# JSON output
claudelint list-rules --format json
```

**Output includes:**

- Rule ID
- Rule name
- Description
- Category
- Severity (error, warning)
- Fixable status

### explain

Show a rule’s details, examples and fix instructions.

**Usage:**

```bash
claudelint explain <rule-id>
```

**Arguments:**

- `<rule-id>` - The ID of the rule to explain (e.g., `skill-name`, `claude-md-size`)

**Examples:**

```bash
# Show full docs for a rule
claudelint explain skill-frontmatter-unknown-keys

# Show docs for a CLAUDE.md rule
claudelint explain claude-md-import-missing
```

**Output includes:**

- Rule title and summary
- Detailed explanation
- How to fix
- Incorrect and correct examples
- Metadata (severity, category, fixable, since version, docs URL)
- When not to use (if applicable)
- Related rules

**Exit Codes:**

- `0` - Rule found and documentation displayed
- `1` - Rule not found (shows available rule categories)

**Progressive disclosure model:**

| Tier | Command | What it shows |
|------|---------|---------------|
| 1 | `claudelint check-all` | Problem + rule ID (table format) |
| 2 | `claudelint check-all --explain` | Why: + Fix: lines per issue |
| 3 | `claudelint explain <rule-id>` | Full documentation page |

## Deprecation Management

### check-deprecated

Check your configuration file for deprecated rules that need to be updated or removed.

**Usage:**

```bash
claudelint check-deprecated [options]
```

**Options:**

| Option | Description | Default |
|--------|-------------|---------|
| `--config <path>` | Path to config file | Auto-detect |
| `--format <format>` | Output format: `table` or `json` | `table` |

**Examples:**

```bash
# Check current config for deprecated rules
claudelint check-deprecated

# Check specific config file
claudelint check-deprecated --config .claudelintrc.json

# JSON output for CI/CD
claudelint check-deprecated --format json
```

**Output includes:**

- Rule ID
- Deprecation reason
- Replacement rule(s)
- Deprecated since version
- Removal version (if scheduled)
- Migration guide URL (if available)

**Exit codes:**

- `0` - No deprecated rules found
- `1` - Deprecated rules found (needs attention)
- `2` - Error (invalid config, file not found, etc.)

### migrate

Rename deprecated rules. Review the warnings for removals and rules that split into several replacements.

**Usage:**

```bash
claudelint migrate [options]
```

**Options:**

| Option | Description | Default |
|--------|-------------|---------|
| `--config <path>` | Path to config file | Auto-detect |
| `--dry-run` | Preview changes without writing to file | `false` |
| `--format <format>` | Output format: `table` or `json` | `table` |

**Examples:**

```bash
# Preview what would change
claudelint migrate --dry-run

# Apply migrations
claudelint migrate
```

**Exit codes:**

- `0` - Successfully migrated (or no deprecated rules found)
- `1` - Manual intervention needed (multiple replacements)
- `2` - Error (invalid config, file not found, etc.)

## Cache Management

### cache-clear

Clear the validation cache. Use this if you're seeing stale validation results or after upgrading claudelint.

**Usage:**

```bash
claudelint cache-clear [options]
```

**Options:**

| Option | Description | Default |
|--------|-------------|---------|
| `--cache-location <path>` | Cache directory to clear | `.claudelint-cache` |

**Examples:**

```bash
# Clear default cache
claudelint cache-clear

# Clear custom cache location
claudelint cache-clear --cache-location /tmp/my-cache
```

**When to use:**

- After upgrading claudelint
- After changing rules or config
- If seeing stale validation results
- Before CI/CD runs (optional)

## Individual Validators

Check one file type with `claudelint validate-<type> [options]`. These commands [fail on warnings by default](#exit-codes). Use [`check-all`](#check-all) for fixes.

**Shared Options** (available on all validators):

| Option | Description | Default |
|--------|-------------|---------|
| `--cwd <path>` | Start the check in this directory | Current directory |
| `--preset <name>` | Select `recommended`, `strict` or `all` when there’s no configuration | `recommended` |
| `--debug-config` | Show how configuration loads | `false` |
| `--rule <id:severity>` | Override a rule for this run. Repeat for several rules | - |
| `--path <path>` | Custom path to the target file or directory. Exits with code 1 when nothing there matches the validator | Auto-detect |
| `-v, --verbose` | Verbose output | `false` |
| `--warnings-as-errors` | Treat warnings as errors | `false` |
| `-c, --config <path>` | Path to configuration file | Auto-detect |
| `--no-config` | Disable configuration file loading | - |
| `--max-warnings <number>` | Accept up to this many warnings | See [exit codes](#exit-codes) |
| `--no-collapse` | Show all issues without collapsing repeated rules | `false` |

`--rule` overrides severity (`off`, `warn` or `error`) without changing rule options.

**Available validators:**

| Command | Validates |
|---------|-----------|
| `validate-claude-md` | CLAUDE.md and AGENTS.md instructions (supports `--explain`) |
| `validate-skills` | Skill structure and frontmatter (supports `--skill <name>`) |
| `validate-agents` | Claude Code subagent definitions |
| `validate-hooks` | Hook definitions and scripts |
| `validate-mcp` | MCP server configuration |
| `validate-settings` | settings.json files |
| `validate-plugin` | Plugin manifest files |
| `validate-lsp` | LSP configuration |
| `validate-output-styles` | Output style structure and frontmatter |
| `validate-commands` | Claude Code command directories and migration to skills |
| `validate-approvals` | [Claude Approvals policies and classifiers](/validators/approvals) |

**Examples:**

```bash
# Validate CLAUDE.md with explanations
claudelint validate-claude-md --verbose --explain

# Validate a specific skill
claudelint validate-skills --skill my-skill

# Check all skills in a directory, one skill directory, or its entry file
claudelint validate-skills --path .agents/skills
claudelint validate-skills --path .agents/skills/my-skill
claudelint validate-skills --path .agents/skills/my-skill/SKILL.md

# Check a single agent or the settings in a project directory
claudelint validate-agents --path .claude/agents/review.md
claudelint validate-settings --path .

# Validate hooks with custom path
claudelint validate-hooks --path ./config/hooks.json

# Any validator with shared options
claudelint validate-mcp --warnings-as-errors --max-warnings 0
```

## Formatting

### format

Format Markdown with markdownlint and Prettier, and JSON and YAML with Prettier. Each total counts a path once.

When installed, ShellCheck reports script problems without editing files. Exit code 1 indicates findings and 2 indicates a ShellCheck failure.

**Usage:**

```bash
claudelint format [options]
```

**Options:**

| Option | Description | Default |
|--------|-------------|---------|
| `--check` | Check formatting without making changes | `false` |
| `--fix` | Apply formatting fixes | `true` |
| `--fix-dry-run` | Preview what would be fixed without writing | `false` |
| `-v, --verbose` | Show detailed output per file | `false` |
| `-c, --config <path>` | Path to configuration file | Auto-detect |
| `--no-config` | Disable configuration file loading | - |

**Modes:**

- **Default** (no flags): Apply fixes and write corrected files
- `--check`: Report pass/fail without modifying files
- `--fix-dry-run`: Report which files would change, without writing

`format` respects your [instruction file settings](/guide/configuration#instruction-files) and ignores.

**Examples:**

```bash
# Check formatting (no changes)
claudelint format --check

# Preview what would be fixed
claudelint format --fix-dry-run

# Apply formatting fixes
claudelint format --fix

# Verbose output to see per-file results
claudelint format --verbose
```

## Development

### watch

Recheck the project on each relevant edit. Edits during a run queue another check. Only the latest result appears.

**Usage:**

```bash
claudelint watch [options]
```

**Options:**

| Option | Description | Default |
|--------|-------------|---------|
| `-v, --verbose` | Verbose output | `false` |
| `--warnings-as-errors` | Treat warnings as errors | `false` |
| `-c, --config <path>` | Path to configuration file | Auto-detect |
| `--no-config` | Disable configuration file loading | - |
| `--debounce <ms>` | Debounce interval in milliseconds | `300` |

The watcher tracks [project files](/guide/file-discovery), imports, ignore files, inherited configs and custom rules, including their local helpers. It skips `.git/`, `node_modules/` and `.claudelint-cache/`.

Each check reloads rules and settings. With `--warnings-as-errors`, warnings fail the check and the watcher keeps running.

**Examples:**

```bash
# Start watching with defaults
claudelint watch

# Custom debounce for slower file systems
claudelint watch --debounce 500

# Watch with specific config
claudelint watch --config strict.json

# Watch with warnings treated as errors
claudelint watch --warnings-as-errors
```

Press `Ctrl+C` to stop watching.

### install-plugin

Print [Claude Code plugin instructions](/integrations/claude-code-plugin) without installing the plugin. Use `--json` for scripts.

```bash
claudelint install-plugin --json
```

## Output streams

`check-all --format json` writes a report to stdout and status messages to stderr. `errorCount` and `warningCount` include all findings. `--quiet` empties `validators[].warnings` without changing the count. [API results](/api/formatters) use a different format.

Use Bash's `pipefail` to keep a failing exit status when piping through `jq`.

```bash
set -o pipefail
claudelint check-all --format json | jq -r '.validators[].errors[].ruleId'
```

Replace `errors` with `warnings` to list warning IDs.

In [CI](/integrations/ci), capture stdout separately to keep diagnostics out of JSON reports.

## Environment Variables

| Variable | Description |
|----------|-------------|
| `NO_COLOR` | Disable color output (respected per [no-color.org](https://no-color.org) standard) |
| `FORCE_COLOR` | Force color output even when not a TTY |
| `CI` | Suppress update notifications when running in CI environments |
| `NO_UPDATE_NOTIFIER` | Suppress update notifications explicitly |

Color is auto-detected based on TTY status. The `--color` and `--no-color` flags override environment variables.

claudelint checks for updates once a day.

## Exit codes

By default, `check-all` allows warnings and individual validators fail on them. `--max-warnings` overrides the configured limit (`-1` allows any number). `--warnings-as-errors` always fails on the first warning.

- **0** means the command passed its threshold. `check-all` can succeed with warnings or zero files checked. Read the summary to confirm coverage. `--allow-empty-input` suppresses the empty-input message.
- **1** indicates a lint error or a warning that fails the run. A validator also returns 1 when an explicit `--path` or `--skill` matches nothing.
- **2** indicates invalid options, invalid configuration or a runtime failure in `check-all`.
- **130** indicates an interrupted `check-all`.

Use `check-all --max-warnings 0` to reject warnings in CI.

## See Also

- [Configuration Guide](./configuration.md) - Config file format and options
- [Rules Catalog](/rules/overview) - All validation rules
- [Auto-fix Guide](./auto-fix.md) - Using auto-fix safely
- [CI/CD Integration](/integrations/ci) - GitHub Actions, GitLab CI, and pre-commit setup
- [npm Scripts](/integrations/npm-scripts) - Adding claudelint to your package.json
- [Troubleshooting](./troubleshooting.md) - Common issues and solutions
