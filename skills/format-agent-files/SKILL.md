---
name: format-agent-files
description: Formats agent project files with markdownlint, prettier, and shellcheck. Use when user asks to "format my files", "fix markdown formatting", "clean up CLAUDE.md or AGENTS.md", or "check shell scripts". Auto-fixes markdown, JSON, YAML formatting and analyzes shell script quality.
version: 2.0.2
argument-hint: "[flags]"
allowed-tools:
  - Bash(node "${CLAUDE_PLUGIN_ROOT}/.claude-plugin/scripts/claudelint.js" *)
---

# Format Agent Files

Run `node "${CLAUDE_PLUGIN_ROOT}/.claude-plugin/scripts/claudelint.js" format` from the project root. It uses markdownlint and Prettier for formatting and can check shell scripts with ShellCheck.

## Usage

Run the bundled launcher from the project directory. If the host leaves the plugin root unexpanded, use the absolute directory two levels above this skill’s `SKILL.md` directory. Use the exit code the tool reports. Do not append `echo $?` or chain other commands. If the package is missing, ask before installing it.

```bash
node "${CLAUDE_PLUGIN_ROOT}/.claude-plugin/scripts/claudelint.js" format $ARGUMENTS
```

## Modes

- `--fix` writes formatting changes. This is the default.
- `--check` reports problems without writing to files.
- `--fix-dry-run` previews formatting problems without writing to files.
- `--verbose` shows details for individual files.

## What Gets Formatted

Paths start at the project root. Ignore files and the project's `ignorePatterns` apply. Preview formatting problems with `node "${CLAUDE_PLUGIN_ROOT}/.claude-plugin/scripts/claudelint.js" format --fix-dry-run --verbose` before writing changes.

### Markdown Files

Markdownlint checks structure. Prettier formats the same Markdown files.

The `CLAUDE.md` validator selects instructions using `targets`, `instructionFiles` and imports. It can include `AGENTS.md` and `AGENTS.override.md`. When Claude Code is a target, it also checks these paths.

- `**/CLAUDE.md`
- `**/.claude/CLAUDE.md`
- `**/CLAUDE.local.md`
- `.claude/rules/**/*.md`

The other Markdown paths cover skills, agents, output styles and legacy commands.

- `**/.agents/skills/*/SKILL.md`
- `**/.claude/skills/*/SKILL.md`
- `skills/*/SKILL.md`
- `.claude/agents/*.md`
- `agents/*.md`
- `.claude/output-styles/*.md`
- `output-styles/*.md`
- `.claude/output-styles/*/*.md`
- `output-styles/*/*.md`
- `.claude/commands/**/*.md`

### JSON Files

Prettier checks these specific files.

- `.claude/settings.json`
- `.claude/settings.local.json`
- `hooks/hooks.json`
- `.claude/lsp.json`
- `.mcp.json`
- `plugin.json`
- `.claude-plugin/plugin.json`
- `.claude-plugin/marketplace.json`

For example, `.claude/hooks/hooks.json` and `.claude-plugin/extra.json` stay untouched.

### YAML Files

Prettier checks YAML under `.claude/`.

- `.claude/**/*.{yaml,yml}`

### Shell Scripts

ShellCheck analyzes these scripts when installed. It leaves their contents unchanged.

- `.claude/**/*.sh`
- `.agents/skills/**/*.sh`
- `skills/**/*.sh`
- `.claude/skills/**/*.sh`

## Examples

Format the selected files.

```bash
node "${CLAUDE_PLUGIN_ROOT}/.claude-plugin/scripts/claudelint.js" format --fix
```

Check formatting in CI.

```bash
node "${CLAUDE_PLUGIN_ROOT}/.claude-plugin/scripts/claudelint.js" format --check
```

Preview problems by file.

```bash
node "${CLAUDE_PLUGIN_ROOT}/.claude-plugin/scripts/claudelint.js" format --fix-dry-run --verbose
```

## Configuration

The npm package includes markdownlint and Prettier. Install ShellCheck separately to check shell scripts. If ShellCheck is missing, the command warns and skips shell analysis.

### Customizing Markdownlint

Create `.markdownlint.json` in your project root:

```json
{
  "default": true,
  "MD013": false,
  "MD033": {
    "allowed_elements": ["kbd", "br"]
  },
  "MD041": true,
  "MD031": true,
  "MD032": true,
  "MD040": true,
  "MD022": true
}
```

`node "${CLAUDE_PLUGIN_ROOT}/.claude-plugin/scripts/claudelint.js" format` will automatically use this configuration.

### Customizing Prettier

Create `.prettierrc.json` in your project root:

```json
{
  "semi": true,
  "singleQuote": true,
  "printWidth": 100,
  "tabWidth": 2,
  "useTabs": false,
  "arrowParens": "always",
  "endOfLine": "lf",
  "proseWrap": "preserve"
}
```

`node "${CLAUDE_PLUGIN_ROOT}/.claude-plugin/scripts/claudelint.js" format` will automatically use this configuration.

## Integration

Add to package.json scripts:

```json
{
  "scripts": {
    "format:claude": "claudelint format --fix",
    "format:claude:check": "claudelint format --check",
    "lint:claude": "claudelint check-all"
  }
}
```

For a standalone Git pre-commit hook, install `claude-code-lint` in the repository root. Stop the hook if either check fails.

```bash
#!/bin/sh
set -e
node ./node_modules/claude-code-lint/bin/claudelint format --check
node ./node_modules/claude-code-lint/bin/claudelint check-all
```

## Exit Codes

- `0` - All formatting checks passed
- `1` - Formatting problems or shell diagnostics remain
- `2` - Invalid claudelint configuration or ShellCheck could not complete

## See Also

- [validate-all](../validate-all/SKILL.md) - Validate Claude files
- [CLI Reference](https://claudelint.com/guide/cli-reference) - Complete CLI documentation
