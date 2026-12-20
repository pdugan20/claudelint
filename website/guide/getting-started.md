---
description: Install claudelint for Claude Code, Codex or both. Check which CLAUDE.md and AGENTS.md files your project uses and resolve your first finding.
outline: 2
---

# Getting started

Run claudelint from your project root. You'll need Node.js 22.13.0 or later. If your project already has claudelint installed and configured, go to [Choose your agents](/guide/getting-started#choose-your-agents).

Moving from 0.18.1 to v1? Follow the [upgrade guide](/guide/upgrading-to-v1) to update your scripts and check the results.

## Install claudelint {#manual-setup}

```bash
npm install --save-dev claude-code-lint
```

Prefer another package manager? Run `pnpm add --save-dev claude-code-lint` or `yarn add --dev claude-code-lint`. Replace `npx` below with `pnpm exec` or `yarn`.

For a new setup, create `.claudelintrc.json` and `.claudelintignore` with the recommended preset. This can also add npm scripts. Skip initialization if your project has a configuration.

```bash
npx claudelint init --yes
```

Add `.claudelint-cache/` to `.gitignore` if needed.

## Choose Claude Code, Codex or both {#choose-your-agents}

Check the **Targets** section at the bottom of the configuration summary.

```bash
npx claudelint print-config --format table
```

| You use | What to look for |
|---|---|
| Claude Code | `claude-code`, the default |
| Codex | `codex` |
| Both | `claude-code, codex` |

Initialization adds both targets when it finds `AGENTS.md`, `.codex/`, `.codex-plugin/` or `.agents/` at the root. If you keep instructions only in subdirectories or use only `AGENTS.override.md`, check the selection yourself.

To change the selection, edit `targets` in your existing configuration. Keep your preset and other settings. A minimal configuration for both agents looks like this.

```json
{
  "extends": "claudelint:recommended",
  "targets": ["claude-code", "codex"]
}
```

Use `targets` to select instruction readers. Codex hooks, MCP servers and plugin manifests can still be checked when the default reader is Claude Code.

For Codex alone, set `targets` to `["codex"]`. [Learn how targets affect validation](/guide/configuration#targets).

## Run your first check {#run-your-first-check}

```bash
npx claudelint check-all
```

Read the file count in the summary. If claudelint checked zero files, confirm that you're in the project root and compare your paths with [File Discovery](/guide/file-discovery). If a file you expected is missing, check your targets and ignore patterns.

## Resolve a finding

If `CLAUDE.md` refers to a file that no longer exists, you'll see an error like this.

```text
CLAUDE.md (1 error)
  2  error  Imported file not found: missing.md  claude-md-import-missing
```

Open line 2 of [the file with the missing import](/rules/claude-md/claude-md-import-missing). Point the import at the right file, restore the missing file or remove the import if it's obsolete. Run `npx claudelint check-all` again.

With Codex enabled, you might see a warning like this.

```text
AGENTS.md (1 warning)
  0  warning  File has 34010 bytes; Codex reads up to 32768  claude-md-codex-size
```

[Codex combines project instructions](/rules/claude-md/claude-md-codex-size) from the root down to the working directory. Remove repetition or move background material to a separate reference. Adding another `AGENTS.md` on the same path still counts toward the combined limit. Rerun the check and look for the warning even if the command succeeds.

After you restore the missing file and shorten the instructions, run the check once more. With just these two files and both readers enabled, the summary should say `Checked 2 files` and `No problems found`.

## Check with an agent {#set-up-with-claude}

You can also ask Claude Code or Codex to run the check. The [agent setup guide](https://claudelint.com/setup-guide.md) covers both checking and installing.

```text
Check this project with the installed claudelint CLI. Tell me which agents
and files the check covers, what it found and what it skipped. Leave the
project unchanged. If setup is missing, explain the smallest change needed.
```

## What gets validated

See [supported files](/guide/file-discovery) for paths, readers and commands. For example, use [`validate-approvals`](/validators/approvals) to check Claude Approvals policies. See [Troubleshooting](/guide/troubleshooting) for missing files and unexpected results.

## Next steps

- [Use the plugin](/integrations/claude-code-plugin)
- [Configure your rules](/guide/configuration)
- [Preview fixes](/guide/auto-fix)
- [Run in CI](/integrations/ci)
