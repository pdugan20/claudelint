# claudelint

[![CI](https://github.com/pdugan20/claudelint/actions/workflows/ci.yml/badge.svg?branch=main&event=push)](https://github.com/pdugan20/claudelint/actions/workflows/ci.yml)
[![Coverage](https://codecov.io/gh/pdugan20/claudelint/graph/badge.svg)](https://codecov.io/gh/pdugan20/claudelint)
[![npm](https://img.shields.io/npm/v/claude-code-lint)](https://www.npmjs.com/package/claude-code-lint)
[![Node.js](https://img.shields.io/node/v/claude-code-lint.svg)](https://www.npmjs.com/package/claude-code-lint)
[![Docs](https://img.shields.io/badge/docs-claudelint.com-blue)](https://claudelint.com)
[![License](https://img.shields.io/github/license/pdugan20/claudelint)](https://github.com/pdugan20/claudelint/blob/main/LICENSE)

A linter for Claude Code projects. Validates CLAUDE.md files, skills, settings, hooks, MCP servers, plugins, and more.

## Quick Start

### Install

Requires Node.js 22.13.0 or later. Run these commands from your project root.

```bash
npm install -g claude-code-lint  # Install globally
claudelint init       # Optional setup for .claudelintrc.json and .claudelintignore
claudelint check-all  # Validate your project
```

Or install as a project dependency and run the CLI with `npx`.

```bash
npm install --save-dev claude-code-lint
npx --no claudelint init  # Optional
npx --no claudelint check-all
```

### Claude Code Plugin

Use claudelint as a Claude Code plugin for interactive validation via slash commands.

Inside Claude Code, add the marketplace and install the plugin.

```text
/plugin marketplace add pdugan20/plugins
/plugin install claudelint@patrick-plugins
```

Or run `claudelint install-plugin` for guided setup.

To try the plugin for a single session without registering the marketplace, run this from your terminal.

```bash
claude --plugin-url https://github.com/pdugan20/claudelint/releases/latest/download/claudelint-plugin.zip
```

The plugin's skills run the `claudelint` CLI, so install the npm package first either way.

See the [Plugin Guide](https://claudelint.com/integrations/claude-code-plugin) for team setup, plugin scopes, and troubleshooting.

## What It Checks

- **CLAUDE.md** -- Size limits, import syntax, circular references, frontmatter
- **Skills** -- Frontmatter schema, structure, referenced files, security
- **Settings** -- JSON schema, permissions, tool names, hook configuration
- **Hooks** -- Event names, script existence, type validation
- **MCP Servers** -- Transport types, URLs, environment variables
- **Plugins** -- Manifest schema, directory structure, cross-references

## CLI

For a project install, prefix these commands with `npx`.

```bash
claudelint check-all                    # Validate everything
claudelint check-all --fix              # Auto-fix issues
claudelint check-all --strict           # Fail on any finding
claudelint validate-skills --path .     # Validate skills
claudelint list-rules                   # Browse all rules
claudelint format --check               # Check formatting
```

## Plugin Skills

After installing the plugin, run a skill such as `/claudelint:validate-all` or ask Claude in your own words.

| Skill | Description |
|-------|-------------|
| `validate-all` | Validate all project files |
| `validate-instructions` | Validate CLAUDE.md files |
| `validate-skills` | Validate skill structure and content |
| `validate-settings` | Validate settings.json |
| `validate-hooks` | Validate hooks.json |
| `validate-mcp` | Validate MCP server configuration |
| `validate-plugin` | Validate plugin.json manifest |
| `format-agent-files` | Format Claude Code files |
| `optimize-instructions` | Interactively optimize CLAUDE.md |

## Documentation

Full documentation is available at **[claudelint.com](https://claudelint.com)**.

Rule documentation is auto-generated from inline metadata in each rule's source code. Run `npm run docs:generate` to regenerate pages after modifying rules.

### Quick Links

- [Getting Started](https://claudelint.com/guide/getting-started)
- [Configuration](https://claudelint.com/guide/configuration)
- [CLI Reference](https://claudelint.com/guide/cli-reference)
- [Rules Overview](https://claudelint.com/rules/overview)
- [Plugin Usage](https://claudelint.com/integrations/claude-code-plugin)
- [CI Setup](https://claudelint.com/integrations/ci)
- [Programmatic API](https://claudelint.com/api/overview)
- [Custom Rules](https://claudelint.com/development/custom-rules)
- [Contributing](https://github.com/pdugan20/claudelint/blob/main/CONTRIBUTING.md)
- [Changelog](https://github.com/pdugan20/claudelint/blob/main/CHANGELOG.md)
