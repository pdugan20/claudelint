# Check or set up claudelint for Claude Code and Codex

Use the user's requested scope. For a check-only request, skip installation and configuration.

## Inspect the project

1. Locate the project root, package manager and installed `claudelint` executable. Use the project's installed version when available. Do not download a package during a check.
2. Look for existing configuration, including a `claudelint` key in `package.json`. Read ignore files. Look for `CLAUDE.md`, `AGENTS.md`, `AGENTS.override.md`, `.agents/`, `.claude/`, `.codex/` and plugin manifests, including in nested packages.
3. If the CLI is missing and installation is out of scope, report the missing dependency and stop. Use a trusted executable.
4. Check for project code in `.claudelint/rules/`. Ordinary lint runs load these modules even if their rules are disabled. Unless the user trusts that code, use `check-all --no-custom-rules` and report that custom checks were skipped. If the installed CLI lacks this flag or the config requires custom rules, report the limitation and stop.

For an upgrade from 0.18.1, follow the [v1 upgrade guide](https://claudelint.com/guide/upgrading-to-v1). Compare coverage and exit codes before and after the upgrade. Keep the existing configuration and hooks.

## Install only when requested

Use Node.js 22.13.0 or later and the project's package manager. For a local npm installation run `npm install --save-dev claude-code-lint`.

For a **new** configuration only, initialize once with the user's selected preset. Use `npx claudelint init --yes` for recommended or specify `--preset strict` or `--preset all`. Review changes to `.claudelintrc.json`, `.claudelintignore` and npm scripts. Preserve existing settings. Suggest ignoring `.claudelint-cache/` if needed.

## Confirm coverage

- With a configuration, use the installed CLI to run `claudelint print-config --format table`. Read **Targets**. With no configuration, the default reader is Claude Code.
- If Codex instruction checks are wanted and `codex` is missing, report the gap. Initialize only if the user requested a new configuration. For an authorized change to an existing config, merge `targets` into it. Use `["codex"]` for Codex alone or `["claude-code", "codex"]` for both. Preserve the preset, overrides and unrelated keys.
- A nested `AGENTS.md` or an override alone may not trigger detection at initialization. Codex metadata, hooks, MCP servers and manifests can produce findings even with the default reader.

## Run and report

For a full check, run `claudelint check-all --no-cache` with the installed executable. A local npm install can use `npx --no claudelint check-all --no-cache`. For built-in rules only, use `claudelint check-all --no-custom-rules`. It already bypasses the cache.

Report the command, active targets, checked file count, errors, warnings, changes and unverified coverage. A successful exit can include warnings or zero checked files. If zero files were checked, investigate the working directory, file locations and ignores. Mark each step completed, skipped or blocked. Explain why you skipped a step or what prevented it.

Formatting, automatic fixes, startup hooks and plugin installation are separate choices. Never rerun setup to add a hook. If requested, follow the [startup guide](https://claudelint.com/integrations/hooks) or the [plugin instructions](https://claudelint.com/integrations/claude-code-plugin) for the selected host. Keep a check-only run read-only.
