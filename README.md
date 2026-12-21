# claudelint

[![npm](https://img.shields.io/npm/v/claude-code-lint)](https://www.npmjs.com/package/claude-code-lint)
[![CI](https://github.com/pdugan20/claudelint/actions/workflows/ci.yml/badge.svg?branch=main&event=push)](https://github.com/pdugan20/claudelint/actions/workflows/ci.yml)

**The linter for Claude Code.** Catch broken `CLAUDE.md` imports, misconfigured hooks and missing skill dependencies before you commit. [Also works with Codex](#codex).

## Quick start

From the project root, run these commands with Node.js 22.13.0 or later.

```bash
npm install --save-dev claude-code-lint
npx claudelint check-all
```

Check the file count in the summary. If you see `Checked 0 files`, [check where claudelint looks](https://claudelint.com/guide/file-discovery).

## What it catches

```text
CLAUDE.md (1 error)
  2  error  Imported file not found: testing.md  claude-md-import-missing
```

If you moved the file to `docs/testing.md`, change line 2 from `@testing.md` to `@docs/testing.md` and rerun the check.

claudelint also checks skill references, settings, hook scripts, MCP servers and plugin manifests. [Browse the rules](https://claudelint.com/rules/overview) or [configure checks for your project](https://claudelint.com/guide/configuration).

## Use it in Claude Code

Install the [Claude Code plugin](https://claudelint.com/integrations/claude-code-plugin) and run `/claudelint:validate-all` in your session. The plugin uses the same CLI.

## Codex

[Enable the Codex target](https://claudelint.com/guide/getting-started#choose-your-agents) to check `AGENTS.md` on its own or alongside `CLAUDE.md`. With the [Codex plugin](https://claudelint.com/integrations/claude-code-plugin#in-codex), run `$validate-all` in your session.

[CLI reference](https://claudelint.com/guide/cli-reference) · [CI setup](https://claudelint.com/integrations/ci) · [Node.js API](https://claudelint.com/api/overview) · [Contributing](https://github.com/pdugan20/claudelint/blob/main/CONTRIBUTING.md) · [Changelog](https://github.com/pdugan20/claudelint/blob/main/CHANGELOG.md) · [License](https://github.com/pdugan20/claudelint/blob/main/LICENSE)
