---
description: Install claudelint and run your first validation of Claude Code project files including CLAUDE.md, skills, hooks, and MCP servers.
outline: 2
---

# Getting Started

claudelint checks the CLAUDE.md files, skills, settings, hooks, and plugins in your Claude Code project.

## Set Up with Claude

Copy this prompt into a Claude Code session.

```text
Set up claudelint for this project to validate my Claude Code files.
Follow the setup guide at https://claudelint.com/setup-guide.md
```

## Manual Setup

### 1. Install

Use Node.js 22.13.0 or later. From your project root, install claudelint as a development dependency.

<CodeTabs :tabs="[
  { label: 'npm', code: 'npm install --save-dev claude-code-lint' },
  { label: 'yarn', code: 'yarn add --dev claude-code-lint' },
  { label: 'pnpm', code: 'pnpm add --save-dev claude-code-lint' }
]" />

<llm-only>

```bash
npm install --save-dev claude-code-lint
```

With Yarn, run `yarn add --dev claude-code-lint`. With pnpm, run `pnpm add --save-dev claude-code-lint`.

</llm-only>

### 2. Validate {#run-your-first-check}

```bash
npx --no claudelint check-all
```

The summary shows how many files claudelint checked. If it reports `Checked 0 files`, check [file discovery](/guide/file-discovery).

Each finding identifies the file, line number, and rule.

```text
CLAUDE.md (1 error)
  2  error  Imported file not found: testing.md  claude-md-import-missing
```

If you moved `testing.md` into `docs/`, change the import on line 2 to `@docs/testing.md` and run the check again.

### 3. Configure (optional) {#save-a-configuration}

The first check works without a configuration file. To create one in a new project, run the following command.

```bash
npx --no claudelint init --yes
```

Review the new `.claudelintrc.json`, `.claudelintignore`, and any changes to `package.json`. See [Configuration](/guide/configuration) to customize the rules.

## What Gets Validated

- **[CLAUDE.md](/validators/claude-md)** - File size, imports, paths, content structure
- **[Skills](/validators/skills)** - Names, descriptions, security, versioning
- **[Settings](/validators/settings)** - Permissions, environment variables
- **[Hooks](/validators/hooks)** - Event types, script references
- **[MCP Servers](/validators/mcp)** - Transport types, URLs, environment variables
- **[Plugins](/validators/plugin)** - Manifest structure, component references
- **[Agents](/validators/agents)** - Names, descriptions, tools, models
- **[LSP](/validators/lsp)** - Transport config, language IDs, extensions
- **[Output Styles](/validators/output-styles)** - Name validation
- **[Commands](/validators/commands)** - Migration checks
- **[Approvals](/validators/approvals)** - Policies and classifiers

## Next Steps

- [Use the Claude Code plugin](/integrations/claude-code-plugin)
- [Run a check when Claude Code starts](/integrations/hooks)
- [Preview automatic fixes](/guide/auto-fix)
- [Run in CI](/integrations/ci)
