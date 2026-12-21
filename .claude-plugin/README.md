# claudelint Plugin for Claude Code

Validate and optimize your Claude Code project files directly in conversation with Claude.

## What This Plugin Does

Ask Claude to check your project for errors, validate configurations, and help you fix issues.

Try "Run all validators" or "Why isn't my skill loading?" Claude can run the appropriate validator and explain what it finds.

## Skills Included

### Validation Skills

- **validate-all** - Run all validators in one command
  - Validates CLAUDE.md, skills, settings, hooks, MCP servers, and plugin manifests
  - Try "check everything", "full audit", "validate my entire project"

- **validate-instructions** - Check CLAUDE.md files for errors
  - Checks file size limits, imports, frontmatter, structure
  - Try "check my CLAUDE.md", "why is my CLAUDE.md too long"

- **validate-skills** - Validate skill files
  - Checks SKILL.md frontmatter, allowed-tools, file references, security
  - Try "check my skill", "why isn't my skill loading"

- **validate-plugin** - Validate plugin manifests
  - Checks plugin.json syntax, required fields, semantic versioning
  - Try "check my plugin config", "why isn't my plugin loading"

- **validate-mcp** - Validate MCP server configs
  - Checks .mcp.json files for transport types, server names, env vars
  - Try "check my MCP config", "why isn't my MCP working"

- **validate-settings** - Validate settings.json files
  - Checks schema, permissions, security, model names
  - Try "check my settings", "permission errors"

- **validate-hooks** - Validate hooks.json files
  - Checks hook events, types, matcher patterns, command references
  - Try "check my hooks", "why isn't my hook firing"

### Quality & Optimization

- **format-agent-files** - Format Claude Code files
  - Formats Markdown, JSON, and YAML with markdownlint and Prettier
  - Checks shell scripts with ShellCheck when installed
  - Try "format my files", "clean up CLAUDE.md"

- **optimize-instructions** - Interactively optimize CLAUDE.md files
  - Helps reduce file size, organize content, split instructions into imported files
  - Explains violations conversationally and asks before making changes
  - Try "my CLAUDE.md is too long", "optimize my config"

## Installation

### Prerequisites

The plugin's skills run the `claudelint` CLI. With Node.js 22.13.0 or later, install the npm package globally or in your project.

```bash
# All projects
npm install -g claude-code-lint

# Or this project only
npm install --save-dev claude-code-lint
```

### From the Marketplace

1. In Claude Code, add the marketplace once.

   ```text
   /plugin marketplace add pdugan20/plugins
   ```

2. Install the plugin.

   ```text
   /plugin install claudelint@patrick-plugins
   ```

Choose **User** for all projects, **Project** to share with collaborators, or **Local** for just you in this repository.

Run `/claudelint:validate-all` to check your project.

### Keeping Up to Date

To [enable automatic updates](https://code.claude.com/docs/en/plugins/install#keep-plugins-updated), open `/plugin`, go to **Marketplaces**, select `patrick-plugins`, and turn on auto-update.

For a manual update, select claudelint under **Installed** and choose **Update now**. Run `/reload-plugins` to load the update in your current session.

The SessionStart check reports CLI updates from npm. Claude Code manages plugin updates
against the installed marketplace, which may pin a different version.

See the [Plugin Guide](https://claudelint.com/integrations/claude-code-plugin) for installation scopes and troubleshooting.

### Local Development / Testing

After [building the CLI](https://github.com/pdugan20/claudelint/blob/main/CONTRIBUTING.md#getting-started), load the plugin from the repository root.

```bash
claude --plugin-dir .
```

## Usage

### Natural Language

Ask Claude to validate your files in your own words.

- "Check everything"
- "Validate my CLAUDE.md"
- "Why isn't my skill loading?"
- "Optimize my config"
- "Format my CLAUDE.md file"

Before approving a command, check that the CLI path points to the installation you trust.

### Manual Skill Invocation

You can also invoke skills directly in Claude Code.

- `/claudelint:validate-all` - Run all validators
- `/claudelint:validate-instructions` - Check CLAUDE.md
- `/claudelint:optimize-instructions` - Optimize CLAUDE.md
- `/claudelint:format-agent-files` - Format files

## Requirements

The plugin looks for the `claude-code-lint` npm package in your project first, then in your global npm installation. Run `npm ls claude-code-lint` to check a project install.

To run validation at session start, [configure a startup hook](https://claudelint.com/integrations/hooks).

## CLI Usage

You can also run the CLI directly. For a project install, prefix these commands with `npx`.

```bash
# Validate everything
claudelint check-all

# Validate CLAUDE.md
claudelint validate-claude-md

# Validate skills
claudelint validate-skills
```

See the [CLI Reference](https://claudelint.com/guide/cli-reference) for all commands and options.

## What Gets Validated

- **CLAUDE.md files** - Size limits, imports, frontmatter, structure
- **Skills** - SKILL.md frontmatter, allowed-tools, security, file references
- **Plugins** - plugin.json schema, required fields, semantic versioning
- **MCP servers** - .mcp.json transport types, server names, environment variables
- **Settings** - settings.json schema, permissions, security, model names
- **Hooks** - hooks.json events, types, matcher patterns, commands
- **Agents** - Agent frontmatter, tools, skills, system prompts
- **Output Styles** - Style file frontmatter, structure, guidelines

## Why Use This Plugin?

### Without this plugin

1. Ask Claude how to check your CLAUDE.md file.
2. Copy the suggested command into your terminal.
3. Run `claudelint validate-claude-md`.
4. Bring the results back to Claude for help.

### With this plugin

Ask Claude to "Check my CLAUDE.md" and review the findings in the same conversation.

## Support

- [GitHub Issues](https://github.com/pdugan20/claudelint/issues)
- [Project README](https://github.com/pdugan20/claudelint#readme)
- [Plugin Development](DEVELOPMENT.md)
- [Contributing](https://github.com/pdugan20/claudelint/blob/main/CONTRIBUTING.md)

## License

[MIT](https://github.com/pdugan20/claudelint/blob/main/LICENSE)
