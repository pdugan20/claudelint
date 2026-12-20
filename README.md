# claudelint

[![npm](https://img.shields.io/npm/v/claude-code-lint)](https://www.npmjs.com/package/claude-code-lint)
[![CI](https://github.com/pdugan20/claudelint/actions/workflows/ci.yml/badge.svg?branch=main&event=push)](https://github.com/pdugan20/claudelint/actions/workflows/ci.yml)

claudelint is a linter for Claude Code and Codex project files. Run it locally, in CI or from an agent session.

Upgrading from 0.18.1? See [Upgrade to v1](https://claudelint.com/guide/upgrading-to-v1) for removed flags, configuration changes and fixes.

## Quick start

From your project root, install claudelint with Node.js 22.13.0 or later.

```bash
npm install --save-dev claude-code-lint
```

For a new setup, create `.claudelintrc.json` and `.claudelintignore`. This can also add scripts to `package.json`. Skip this step if you already have a configuration.

```bash
npx claudelint init --yes
```

Check the active targets for instruction files.

```bash
npx claudelint print-config --format table
```

**Using Codex?** Look for `codex` under `Targets`. If it's missing, [update `targets`](https://claudelint.com/guide/configuration#targets) in `.claudelintrc.json`. Use `["codex"]` for Codex alone or `["claude-code", "codex"]` for both.

Run the linter and check the file count in the summary.

```bash
npx claudelint check-all
```

## What it checks

- **Instructions** — Missing `CLAUDE.md` imports or oversized `AGENTS.md` chains.
- **Skills** — Broken links in `SKILL.md` or invalid `agents/openai.yaml`.
- **Settings** — Invalid Claude Code permissions.
- **Hooks** — Unknown events or missing scripts.
- **MCP servers** — Conflicting `command` and `url` settings in Codex.
- **Plugins** — Version mismatches between manifests.

[See which files claudelint checks](https://claudelint.com/guide/file-discovery) or [look up a rule](https://claudelint.com/rules/overview).

## Run it in Claude Code or Codex

The [optional plugin](https://claudelint.com/integrations/claude-code-plugin) uses the same CLI. Once installed, run `/claudelint:validate-all` in Claude Code or `$validate-all` in Codex.

[CLI reference](https://claudelint.com/guide/cli-reference) · [CI setup](https://claudelint.com/integrations/ci) · [Node.js API](https://claudelint.com/api/overview) · [Contributing](https://github.com/pdugan20/claudelint/blob/main/CONTRIBUTING.md) · [Changelog](https://github.com/pdugan20/claudelint/blob/main/CHANGELOG.md) · [License](https://github.com/pdugan20/claudelint/blob/main/LICENSE)
