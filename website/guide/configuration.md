---
description: Configure claudelint with rules, presets, ignore patterns, overrides, and output options using .claudelintrc.json or package.json.
---

# Configuration

Choose which agents read your project instructions, then select a preset and override individual rules. For a new project, start with [Getting started](/guide/getting-started).

## Targets for Claude Code and Codex {#targets}

`targets` selects instruction readers and affects which skill fields claudelint recognizes. The default is `["claude-code"]`. To include Codex's instruction checks, merge `targets` into your existing configuration. Keep your current preset, ignores and overrides.

| Project | Value | Instruction files |
|---|---|---|
| Claude Code | `["claude-code"]` | `CLAUDE.md` and the [AGENTS.md files Claude Code reads](#instruction-files) |
| Codex | `["codex"]` | The nonempty `AGENTS.override.md` or `AGENTS.md` in each folder |
| Both | `["claude-code", "codex"]` | Each file receives the checks for the agents that read it |

```json
{
  "extends": "claudelint:recommended",
  "targets": ["claude-code", "codex"]
}
```

If `CLAUDE.md` sits beside `AGENTS.md`, Claude Code normally reads the first and Codex the second. Codex checks include the [combined 32 KiB budget](/rules/claude-md/claude-md-codex-size). A file read only by Codex skips Claude Code's import and per-file size checks.

Some files identify their reader by their path. A project can get findings for [Codex hooks](/validators/hooks#claude-code-and-codex), [MCP servers](/validators/mcp#codex-config-toml), [plugin manifests](/validators/plugin#portable-and-codex-manifests) or [skill metadata](/validators/skills) even if `codex` is absent from `targets`.

When initializing, claudelint adds both targets for `AGENTS.md`, `.agents/`, `.codex/` or `.codex-plugin/` at the root. Check the **Targets** section of `npx claudelint print-config --format table` after setup, especially with nested instructions or just `AGENTS.override.md`.

## Configuration Files

claudelint will automatically search for configuration files in the following order:

1. `.claudelintrc.json` - JSON configuration file (recommended)
2. `package.json` - Configuration in the `claudelint` field

The search starts in the current directory and walks up the directory tree until a configuration file is found or the root is reached.

## Configuration Format

### Basic Structure

```json
{
  "extends": "claudelint:recommended",
  "rules": {
    "claude-md-size": "warn"
  },
  "overrides": [],
  "ignorePatterns": [],
  "output": {},
  "reportUnusedDisableDirectives": false,
  "instructionFiles": "claude-md-or-agents-md",
  "targets": ["claude-code"]
}
```

### Extends

The `extends` field allows you to inherit configuration from other config files or npm packages.

**Relative paths:**

```json
{
  "extends": "../.claudelintrc.json",
  "rules": {
    "claude-md-size": "warn"
  }
}
```

**Node modules:**

```json
{
  "extends": "@company/claudelint-config"
}
```

**Multiple extends:**

```json
{
  "extends": ["./base.json", "./strict.json"]
}
```

**Built-in presets:**

claudelint ships with three built-in presets you can use directly:

```json
{
  "extends": "claudelint:recommended"
}
```

- `claudelint:recommended` - A curated subset of rules focused on correctness, security, and broad applicability. Best for most projects. This is the default when no config file is present.
- `claudelint:strict` - Everything in recommended, plus additional quality and best-practice rules. Good for teams that want stricter guardrails.
- `claudelint:all` - Every rule at its source-defined severity. Maximum coverage for comprehensive audits.

You can extend a preset and override individual rules:

```json
{
  "extends": "claudelint:recommended",
  "rules": {
    "skill-missing-changelog": "off",
    "skill-body-too-long": "error"
  }
}
```

::: tip
Without a configuration file, the CLI uses the **recommended** preset. In a standalone configuration, include `"extends": "claudelint:recommended"` to keep that selection. With no preset or base, unspecified rules use their registered defaults, which can enable additional checks. The CLI’s `--preset` option applies when no configuration is loaded.
:::

**Merge behavior:**

When extending configs, claudelint merges configurations in this order:

1. Base config (first in extends array)
2. Additional extended configs (in order)
3. Current config (overrides everything)

Later configs can replace individual rules. Overrides apply in declaration order. When several parents inherit the same override, the resolved config keeps it once at its last position. Separately declared overrides stay distinct. Ignore patterns keep their first occurrence. A circular dependency stops the check and reports the chain.

See [Monorepo documentation](/integrations/monorepos) for detailed examples.

### Rules

Rules can be configured with a severity level or a full configuration object:

```json
{
  "rules": {
    "claude-md-size": "warn",
    "claude-md-import-missing": "off"
  }
}
```

Severity levels:

- `"off"` - Disable the rule
- `"warn"` - Treat violations as warnings
- `"error"` - Treat violations as errors

For rules that support options:

```json
{
  "rules": {
    "claude-md-size": {
      "severity": "warn",
      "options": {
        "maxSize": 50000
      }
    }
  }
}
```

### Available Rules

See the [Rules Reference](/rules/overview) for the complete list of available rules, or run `claudelint list-rules`.

### Overrides

Override rules for specific file patterns. Patterns are relative to the configuration file's directory and include hidden directories such as `.claude`. Inherited overrides use the consuming configuration's directory; later matching overrides win. For an API configuration object, patterns are relative to the linter's `cwd`.

```json
{
  "overrides": [
    {
      "files": ["examples/**/CLAUDE.md"],
      "rules": {
        "claude-md-size": "off"
      }
    },
    {
      "files": [".claude/skills/**/SKILL.md"],
      "rules": {
        "skill-body-too-long": "warn"
      }
    }
  ]
}
```

### Ignoring Files

Patterns to exclude from linting (in addition to `.claudelintignore`):

```json
{
  "ignorePatterns": ["fixtures/**/CLAUDE.md", ".cache/", "coverage/"]
}
```

### Output Options

Configure output formatting:

```json
{
  "output": {
    "format": "stylish",
    "verbose": false,
    "color": true
  }
}
```

Options:

- `format` selects `stylish`, `compact`, `json`, `sarif` or `github` for `check-all`. For machine-readable output with version 0.18.0, pass `--format` on the command line.
- `verbose` - Include file discovery, skipped validators and timing in the human-readable `check-all` report
- `color` - Enable/disable color output (auto-detected by default)

### Inline Disables

You can disable rules for specific files, lines, or blocks using HTML comments, and optionally report unused disable directives. See [Inline Disable Directives](./inline-disables.md) for syntax, examples, and the `reportUnusedDisableDirectives` option.

### Max Warnings

`check-all` fails when the warning count exceeds `maxWarnings`. Individual validators use their own [warning thresholds](/guide/cli-reference#exit-codes).

```json
{
  "maxWarnings": 10
}
```

Set to `0` to fail on any warning. Omit the field to allow unlimited warnings.

The CLI `--max-warnings` option overrides this config value:

```bash
# Override config maxWarnings with CLI option
claudelint check-all --max-warnings 5

# Fail on any warning
claudelint check-all --max-warnings 0
```

### Instruction Files

This option affects Claude Code only. Choose [targets](/guide/configuration#targets) to check Codex instructions.

Tell claudelint which project instruction files Claude Code reads, so it validates the same `AGENTS.md` files. The values match Claude Code's **Project instructions** setting:

| Value | Validated `AGENTS.md` files |
|---|---|
| `"claude-md-or-agents-md"` (default) | Only where no `CLAUDE.md`, `.claude/CLAUDE.md`, or `CLAUDE.local.md` applies |
| `"claude-md-and-agents-md"` | Every `AGENTS.md` Claude Code reads, alongside the `CLAUDE.md` files |

```json
{
  "instructionFiles": "claude-md-and-agents-md"
}
```

Claude Code keeps this setting in user or managed settings, so a repository can't declare it. Set the option when your team configures Claude Code to read both files. `claudelint format` uses the same option to decide which `AGENTS.md` files to format. See [AGENTS.md](/validators/claude-md#agents-md) for which files each value covers.

## package.json Configuration

You can also configure claudelint in your `package.json`:

```json
{
  "name": "my-project",
  "version": "1.0.0",
  "claudelint": {
    "rules": {
      "claude-md-size": "off"
    }
  }
}
```

## .claudelintignore

See [File Discovery — Ignoring Files](./file-discovery.md#ignoring-files) for `.claudelintignore` syntax, `.gitignore` integration, and default ignores.

## CLI Overrides

Config file settings can be overridden with CLI flags (`--config`, `--format`, `--strict`, `--max-warnings`, `--rule`). See the [CLI Reference](./cli-reference.md) for all commands and options.

## Example Configuration

Complete example `.claudelintrc.json`:

```json
{
  "rules": {
    "claude-md-size": "warn",
    "claude-md-import-missing": "error",
    "claude-md-import-circular": "error",
    "skill-missing-shebang": "warn",
    "skill-dangerous-command": "error"
  },
  "overrides": [
    {
      "files": ["examples/**/CLAUDE.md"],
      "rules": {
        "claude-md-size": "off"
      }
    }
  ],
  "ignorePatterns": ["fixtures/**/CLAUDE.md", ".cache/"],
  "output": {
    "format": "stylish",
    "verbose": false,
    "color": true
  },
  "reportUnusedDisableDirectives": true,
  "maxWarnings": 10
}
```

## Hierarchical Configuration

claudelint searches for configuration files starting from the current directory and walking up the directory tree. This allows for:

- Project-level configuration in the project root
- Repository-level configuration in monorepo roots
- Global configuration in home directory

The first configuration file found is used. Files lower in the tree take precedence over files higher up.

## Programmatic API

To lint files from another tool or script, start with the [Node.js API](/api/overview). Use [`resolveConfig`](/api/functional-api#resolveconfig) to inspect the rules for a particular file.
