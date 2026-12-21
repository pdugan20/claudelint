---
description: Install claudelint, check your Claude Code project and fix a broken import in CLAUDE.md. You can also enable Codex checks for AGENTS.md.
outline: 2
---

# Getting started

Run claudelint from your project root with Node.js 22.13.0 or later. It checks Claude Code files by default. [Using Codex?](/guide/getting-started#choose-your-agents)

## Install claudelint {#manual-setup}

```bash
npm install --save-dev claude-code-lint
```

## Run your first check

```bash
npx claudelint check-all
```

Look for the number of files checked and `No problems found`. If you see `Checked 0 files` or an expected file is missing, [check the file paths and ignore rules](/guide/troubleshooting#no-files-checked-or-missing-codex-findings).

With pnpm, use `pnpm add -D claude-code-lint` and `pnpm exec claudelint check-all`. With Yarn, use `yarn add --dev claude-code-lint` and `yarn claudelint check-all`.

## Resolve a finding

Suppose you moved your testing guide into `docs/` and left the old import in `CLAUDE.md`. The report points to line 2.

```text
CLAUDE.md (1 error)
  2  error  Imported file not found: testing.md  claude-md-import-missing
```

Update the [import](/rules/claude-md/claude-md-import-missing) to match the file's new location.

```diff
-@testing.md
+@docs/testing.md
```

Run `npx claudelint check-all` again. The import error should be gone. For other findings, look up the last column in the [rules index](/rules/overview).

## What gets validated

The default check covers instructions, skills, settings, hooks, MCP servers and plugins. [Find your file](/guide/file-discovery) or [run one validator](/validators/overview).

## Save a configuration

You can run the first check without a configuration file. To customize the rules in a new project, run the following command once. Skip it if the project already has a configuration.

```bash
npx claudelint init --yes
```

Review the new `.claudelintrc.json` and `.claudelintignore` files and any scripts added to `package.json`. Add `.claudelint-cache/` to `.gitignore` if needed.

## Check AGENTS.md for Codex {#choose-your-agents}

With a [configuration](#save-a-configuration) in place, check **Targets** in the output of this command.

```bash
npx claudelint print-config --format table
```

Initialization selects both agents when it finds `AGENTS.md`, `.codex/`, `.codex-plugin/` or `.agents/` at the root. Nested instructions or `AGENTS.override.md` alone can leave Codex out.

If `codex` is missing, add `targets` to your existing configuration. Keep your preset and other settings. For example, this configuration checks both agents.

```json
{
  "extends": "claudelint:recommended",
  "targets": ["claude-code", "codex"]
}
```

For Codex alone, use `["codex"]`. Run `npx claudelint check-all` again. Codex hooks and MCP servers can produce findings even without the [Codex instruction target](/guide/configuration#targets).

### An instruction file is too large

```text
AGENTS.md (1 warning)
  0  warning  File has 34010 bytes; Codex reads up to 32768  claude-md-codex-size
```

[Codex combines instructions](/rules/claude-md/claude-md-codex-size) from the project root to your working directory. Remove repetition or move reference material out of that chain. Rerun the check and confirm the warning is gone. A check with warnings can still succeed.

## Check with an agent {#set-up-with-claude}

With the [Claude Code plugin](/integrations/claude-code-plugin#in-claude-code) installed, run `/claudelint:validate-all`. In [Codex](/integrations/claude-code-plugin#in-codex), use `$validate-all`.

You can also paste this prompt into either agent without installing the plugin.

```text
Check this project with the installed claudelint CLI. Tell me which agents
and files the check covers, what it found and what it skipped. Leave the
project unchanged. If setup is missing, explain the smallest change needed.
```

## Next steps

- [Run a check when Claude Code starts](/integrations/hooks)
- [Preview automatic fixes](/guide/auto-fix)
- [Run in CI](/integrations/ci)
- [Use the Node.js API](/api/overview)
- [Set up a project with an agent](https://claudelint.com/setup-guide.md)
