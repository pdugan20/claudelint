# claudelint

[![CI](https://github.com/pdugan20/claudelint/actions/workflows/ci.yml/badge.svg?branch=main&event=push)](https://github.com/pdugan20/claudelint/actions/workflows/ci.yml)
[![Coverage](https://codecov.io/gh/pdugan20/claudelint/graph/badge.svg?token=DNB36W9D5A)](https://codecov.io/gh/pdugan20/claudelint)
[![npm](https://img.shields.io/npm/v/claude-code-lint)](https://www.npmjs.com/package/claude-code-lint)
[![Node.js](https://img.shields.io/node/v/claude-code-lint.svg)](https://www.npmjs.com/package/claude-code-lint)
[![Docs](https://img.shields.io/badge/docs-claudelint.com-blue)](https://claudelint.com)
[![License](https://img.shields.io/github/license/pdugan20/claudelint)](LICENSE)

A linter for Claude Code and Codex projects. Validates CLAUDE.md and AGENTS.md files, skills, settings, hooks, MCP servers, plugins, and more, including the shared [Agent Skills](https://agentskills.io/specification) and [Agent Plugins](https://agent-plugins.org/specification) formats.

## Quick Start

### Install

```bash
npm install -g claude-code-lint
claudelint init       # Creates .claudelintrc.json and .claudelintignore
claudelint check-all  # Validate your project
```

Or install as a project dependency:

```bash
npm install --save-dev claude-code-lint
npx claudelint init
npx claudelint check-all
```

### Claude Code Plugin

Use claudelint as a Claude Code plugin for interactive validation via slash commands.

Inside Claude Code, add the marketplace and install the plugin:

```text
/plugin marketplace add pdugan20/plugins
/plugin install claudelint@patrick-plugins
```

Or run `claudelint install-plugin` for guided setup.

To trial the plugin for a single session without registering the marketplace:

```bash
claude --plugin-url https://github.com/pdugan20/claudelint/releases/latest/download/claudelint-plugin.zip
```

The plugin's skills run the `claudelint` CLI, so install the npm package first either way.

See the [Plugin Guide](https://claudelint.com/integrations/claude-code-plugin) for team setup, plugin scopes, and troubleshooting.

## What It Checks

- **CLAUDE.md and AGENTS.md** -- Size limits (including Codex's 32 KiB instruction budget), import syntax, circular references, frontmatter
- **Skills** -- Agent Skills frontmatter, Claude Code's additions, Codex's `agents/openai.yaml`, structure, referenced files, security
- **Settings** -- JSON schema, permissions, tool names, hook configuration
- **Hooks** -- Event names, script existence and handler types, for Claude Code and Codex hooks files
- **MCP Servers** -- Transport types, URLs and environment variables in `.mcp.json`, and the MCP servers in Codex's `.codex/config.toml`
- **Plugins** -- Claude Code, Codex and portable manifests, directory structure, cross-references, and agreement between manifests

### Claude Code and Codex

Tell claudelint which agents your project is set up for with `targets` in `.claudelintrc.json`. It defaults to Claude Code. `claudelint init` adds Codex when it finds Codex files:

```json
{ "targets": ["claude-code", "codex"] }
```

For Claude Code plugins, run `claude plugin validate` too. It reports what Claude Code's loader rejects, and claudelint checks the rest. See [Plugins](https://claudelint.com/validators/plugin#with-claude-plugin-validate).

## CLI

```bash
claudelint check-all                    # Validate everything
claudelint check-all --fix              # Auto-fix issues
claudelint check-all --strict           # Zero-tolerance mode
claudelint validate-skills --path .     # Validate specific component
claudelint list-rules                   # Browse all rules
claudelint format --check               # Check formatting
```

## Plugin Skills

After installing as a plugin, use skills via `/skill-name` or natural language:

| Skill | Description |
|-------|-------------|
| `validate-all` | Validate all project files |
| `validate-cc-md` | Validate CLAUDE.md files |
| `validate-skills` | Validate skill structure and content |
| `validate-settings` | Validate settings.json |
| `validate-hooks` | Validate hooks.json |
| `validate-mcp` | Validate MCP server configuration |
| `validate-plugin` | Validate plugin.json manifest |
| `format-cc` | Format Claude Code files |
| `optimize-cc-md` | Interactively optimize CLAUDE.md |

## Documentation

Full documentation is available at **[claudelint.com](https://claudelint.com)**.

Rule documentation is auto-generated from inline metadata in each rule's source code. Run `npm run docs:generate` to regenerate pages after modifying rules.

### Quick Links

- [Getting Started](https://claudelint.com/guide/getting-started)
- [Configuration](https://claudelint.com/guide/configuration)
- [Rules Overview](https://claudelint.com/guide/rules-overview)
- [Plugin Usage](https://claudelint.com/integrations/claude-code-plugin)
- [Programmatic API](https://claudelint.com/api/overview)
- [Custom Rules](https://claudelint.com/development/custom-rules)
- [Contributing](CONTRIBUTING.md)
- [Changelog](CHANGELOG.md)
