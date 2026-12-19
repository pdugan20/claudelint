---
description: "Explore claudelint's internal architecture: the validation pipeline, rules vs validators, project structure, and key subsystems."
---

# Architecture

This document describes the internal architecture of claudelint for contributors. For the project's validation philosophy, scope boundaries, and design principles, see [Design Philosophy](/development/design-philosophy).

## System Overview

`check-all` reads configuration, discovers files, determines which agents read them, runs applicable checks and formats the findings. The warning threshold determines whether warnings fail the command.

<PipelineDiagram />

## Rules vs validators

### Rules

A rule checks one condition and reports findings. For example, [`claude-md-codex-size`](/rules/claude-md/claude-md-codex-size) checks the size of the instruction chain Codex reads. Rule modules in [`src/rules/`](https://github.com/pdugan20/claudelint/tree/main/src/rules) contain the implementation and metadata for the [generated reference](/rules/overview).

### Validators

A validator discovers and parses files for a category, then runs its enabled rules. For example, the [instructions validator](/validators/claude-md) identifies which reader uses each file. A Claude Code import check can skip files read only by Codex. The [file index](/validators/overview) maps paths to validators.

## Validation Pipeline

A `claudelint check-all` invocation flows through these stages:

### Configuration

The CLI loads configuration from `.claudelintrc.json` (if present), merging CLI flags, config file settings, and default values. Config controls which rules are enabled, severity overrides, and options like `--fix` and `--cache`. See the [Configuration Guide](/guide/configuration) for resolution order.

### File Discovery

Each validator declares file patterns (e.g., `SKILL.md`, `.mcp.json`). Validators discover matching files in the project directory, respecting `.gitignore` and path filters. See [File Discovery](/guide/file-discovery) for the complete list.

### Parallel Execution

All enabled validators run concurrently via `Promise.all()`. Each validator independently:

1. Finds files matching its patterns
2. Reads and parses Markdown, JSON, YAML or TOML content
3. Executes its category's rules via `executeRulesForCategory()`
4. Aggregates results

### Rule Execution

Each rule receives a `RuleContext` with the file path, content, and user-configured options. Rules call `context.report()` to emit violations with messages, line numbers, and optional auto-fixes. See the [Rule System](/development/rule-system) for implementation patterns.

### Result Formatting

Results are formatted for output. Built-in formatters: `stylish` (default table), `json`, `compact`, `sarif`, and `github` (for PR annotations). Custom formatters can be loaded by path. See the [API Formatters docs](/api/formatters) for details.

### Exit code

The CLI reports the result according to the [command and warning threshold](/guide/cli-reference#exit-codes). Consumers of the Node.js API decide how to handle the returned results.

## Project Structure

```text
claudelint/
├── src/
│   ├── api/               # Programmatic API (ClaudeLint class, formatters)
│   ├── cli/               # CLI commands (Commander.js)
│   ├── rules/             # One directory per rule category
│   ├── schemas/           # Zod schemas for frontmatter validation
│   ├── types/             # TypeScript types and interfaces
│   ├── validators/        # Validator orchestrators
│   └── utils/             # Shared utilities
├── tests/                 # Test files
├── skills/                # Shared plugin skills
├── plugin.json            # Portable plugin manifest
├── .codex-plugin/         # Codex plugin manifest
├── .claude-plugin/        # Plugin manifest and metadata
├── website/               # VitePress documentation site
├── scripts/               # Build and automation scripts
└── schemas/               # Generated JSON schemas
```

## Key Subsystems

### API Layer

claudelint exposes both a CLI and a [programmatic API](/api/overview) that share the same validation engine. The API in [`src/api/`](https://github.com/pdugan20/claudelint/tree/main/src/api) provides a class-based interface (`ClaudeLint`) and functional utilities (`lint`, `lintText`, `formatResults`), making claudelint embeddable in other tools, editors, and CI scripts.

### Schema Layer

Zod schemas in [`src/schemas/`](https://github.com/pdugan20/claudelint/tree/main/src/schemas) define the expected structure of skill frontmatter, agent frontmatter, output style frontmatter, and other configuration formats. [Schema-delegating rules](/development/rule-system#schema-delegating-rules) wrap these schemas as thin validators, keeping validation logic in one place while making each check individually configurable.

### Caching

The [`ValidationCache`](/development/internals#caching) caches results keyed by validator name. Cache entries are invalidated when the claudelint version or configuration changes, when a validated file's modification time changes, when discovery finds a different set of files, or when a file a rule depends on is created, deleted or changed. Use `--no-cache` for a fresh project check.

### Diagnostic Collection

Library code uses [`DiagnosticCollector`](/development/internals#diagnostic-collection) instead of `console` directly. This keeps the library testable, supports programmatic usage, and provides structured diagnostics with source tracking.

## See Also

- [Rule System](/development/rule-system) — Rule interface, implementation patterns, and registries
- [Internals](/development/internals) — Caching, parallel execution, and CLI implementation details
- [Custom Rules](/development/custom-rules) — Build your own validation rules
- [Contributing](/development/contributing) — Contribution guidelines and rule checklist
