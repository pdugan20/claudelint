# Threat model

Codex Security reads this file as the repository's threat model. It describes how claudelint
works, where untrusted input enters, and the controls the code must keep.

## Scope and protected assets

claudelint is a linter for agent configuration, published to npm as `claude-code-lint` with a
CLI and a Node API. The repository also ships an agent plugin and a static documentation site
(`src/`, `.claude-plugin/`, `website/`). There is no hosted service and no user account.

Protected assets are the files and credentials on the machine that runs claudelint, the
project being linted, CI jobs that run it, and the integrity of published releases.

## Entry points

- **Project files**, including CLAUDE.md, AGENTS.md, skills, settings, hooks, MCP configuration
  and the imports they reference. They may come from a repository the user hasn't reviewed.
- **claudelint configuration**, including configs it extends.
- **Project rule modules** in `.claudelint/rules/`. `check-all` loads and runs this code before
  it validates the configuration, even when the rules are disabled
  (`src/utils/rules/loader.ts`).
- **A custom formatter path**, which is imported and run (`src/api/formatter.ts`).
- **CLI arguments and Node API options.**
- **Upstream documentation and schemas** read by maintainer scripts and the weekly
  upstream-watch workflow.
- **Pull requests, dependencies and release tags.**

## Trust boundaries

- Files being linted are untrusted data. Linting them must never run them.
- Project rule modules and custom formatters are trusted code with the user's full
  permissions. Running `check-all` on an unreviewed repository runs its rule modules, unless
  `--no-custom-rules` is set. The documentation says so, and changes must keep it clear.
- External tools such as ShellCheck receive untrusted content and run with the user's
  permissions.
- Upstream content is data. It can open an issue, and it must not change code or rules on
  its own.

## Sensitive data and privileged actions

Linted files can contain secrets. Privileged actions are writing files with `--fix`, loading
project code, starting external tools, and publishing to npm.

## Required controls

1. **No execution of linted content.** Parse configuration, hooks and scripts as data. Never
   run a command found in a linted file.
2. **Project code.** Load rule modules only from the documented folder and formatters only from
   an explicit path. `--no-custom-rules` must skip every project module, and the plugin's
   startup check must keep using it.
3. **Files.** Bound import depth and cycles. Resolve symlinks before deciding whether a file is
   inside the project. Report references outside the project without exposing their contents.
4. **Fixes.** Write only when the user asks for fixes. Stage changes, recheck the source before
   replacing it, and never overwrite a file that changed (`src/utils/filesystem/write.ts`).
5. **External tools.** Start tools with argument arrays. Never build a shell command from file
   names or file contents.
6. **Input limits.** Keep parsers and regular expressions bounded on large or hostile input.
7. **Output.** Don't print secret values. Escape file names and messages in SARIF and GitHub
   output, so a linted file can't add its own annotations.
8. **Releases.** Publish only from a version tag, through npm trusted publishing with
   provenance. Keep installs locked and GitHub Actions pinned to commit SHAs
   (`.github/workflows/publish.yml`).

## Areas that need attention

- Rule loading, custom formatters and anything that adds another way to load project code.
- Auto-fixes that create, move or change the permissions of files.
- Import and symlink handling.
- Changes to the release workflow or its permissions.

## Out of scope

- Harm from rule modules or formatters the user chose to trust.
- An attacker who already controls the user's machine or npm account.

## When to update this file

Update it when claudelint loads code from a new place, starts a new external tool, makes
network requests while linting, or changes how it publishes.
