---
description: Move from 0.18.1 to v1. Update CLI flags, check CI results and keep the original source when saving fixes.
outline: 2
---

# Upgrade to v1

If you use claudelint 0.18.1, start by removing `--fast` and `--stats` from your scripts. Both flags stop the v1 CLI with exit code 2. Keep your existing configuration, presets and hooks. Skip `init`.

## Compare the two runs

Use Node.js 22.13.0 or later. From the project root, run these commands with your current version. Skip `print-config` if you have no configuration file. Record the targets, checked file count, error and warning totals, and exit code. Repeat the commands after upgrading.

```bash
npm exec --no -- claudelint --version
npx --no claudelint print-config --format table
npx --no claudelint check-all --no-cache --verbose
```

Ordinary checks load code from `.claudelint/rules/`. If you haven't reviewed those modules, use `check-all --no-custom-rules --verbose` with a configuration that contains only built-in rules. This skips custom checks and the cache.

Once 1.0.0 is available on npm, update the project dependency and commit the lockfile with your changes.

```bash
npm install --save-dev claude-code-lint@1
```

Check that the installed version starts with `v1.` and that the targets cover the agents you use. An exit code of 0 can mean that no files matched. Compare the files in the verbose output with [file discovery](/guide/file-discovery) before accepting a clean run.

## Update scripts and CI

| If you use | What to change |
|---|---|
| `--fast` | Remove it for a full check. Use `--changed` only when you want to limit the check to uncommitted changes, including untracked files. |
| `--stats` | Remove it. Use `--timing` for time per validator. For counts by rule, run `check-all --format json` and group `validators[].errors` and `validators[].warnings` by `ruleId`. |
| `--max-warnings` | Pass a whole number such as `0` or `5`, or `-1` for unlimited warnings. Remove units and other suffixes. |
| `--quiet` | Read `warningCount` for the total. Drop `--quiet` if you need the individual warnings. Hidden warnings still count toward the limit. |
| `--output-file` | Check the process exit code before consuming the saved report. Lint failures, empty selections and configuration errors replace the previous output. |

By default, `check-all` allows warnings and individual validators fail on the first warning. An explicit `--max-warnings` overrides the configured limit. Remove `--warnings-as-errors` and `--strict` if your CI job allows some warnings.

Handle [exit codes](/guide/cli-reference#exit-codes) separately. Code 1 means a lint error or a failed warning threshold. A validator also returns 1 if an explicit `--skill` or `--path` matches nothing. Code 2 can mean invalid options, a configuration error or a failed run. Read the diagnostic before retrying.

For committed changes, use `--since <ref>` with a valid Git revision. It checks from the merge base to `HEAD`. In a [monorepo](/integrations/monorepos), each nested package owns its files. Use `--workspaces` to include them all. A command-line warning limit applies to the combined report.

## Check rules and overrides

`validate-config` checks rule IDs, severities and options. Fix invalid entries inside `overrides` too. Use `resolve-config` with a file from each override to see which settings apply.

```bash
npx --no claudelint validate-config
npx --no claudelint resolve-config CLAUDE.md
```

If the configuration references trusted project rules, append `--custom-rules` to both commands. They skip project modules by default. If loading fails, correct the reported rule file. For example, use `warn` for a rule’s default severity instead of `warning`.

Use `"off"`, `"warn"` or `"error"` for a severity. If a rule has options, replace arrays such as `["warn", {"maxLines": 600}]` with an object. Merge the rule into your existing configuration.

```json
{
  "rules": {
    "skill-body-too-long": {
      "severity": "warn",
      "options": { "maxLines": 600 }
    }
  }
}
```

A command-line setting such as `--rule skill-body-too-long:error` takes precedence over file overrides and keeps `maxLines`.

If you see new findings, check these inputs first.

- **Markdown** — A disable directive inside example code has no effect. For a nested import, follow the reported file and line. Put any [suppression](/guide/inline-disables) on the import in the file you're checking.
- **Claude Code MCP servers** — Set an explicit `timeout` to at least 1,000 milliseconds or omit it. Check the URL on `streamable-http` servers the same way you would for `http`. WebSocket servers support `headers` and reject `oauth`. See the [MCP schema](/api/schemas/mcp).
- **Claude Code settings** — Give each `sshHostCommands` entry an ID that's unique across both `sshHostCommands` and `sshConfigs`. See the [settings schema](/api/schemas/settings).

## Update Node.js integrations

The `ClaudeLint` constructor can now throw on invalid rules. It doesn't load project modules. If you need custom rules, run the CLI. For built-in rules, you can pass an explicit `config` to the constructor.

Pass a real filename to `lintText` so the right validator runs. The `validators` array from `await getFileInfo(filePath)` lists only the validators that match the path. For an ignored path, `lintText` returns `[]` by default. Set `warnIgnored: true` to surface a warning.

```ts
import { ClaudeLint } from 'claude-code-lint';

const linter = new ClaudeLint();
const results = await linter.lintText('# Project\n', {
  filePath: 'CLAUDE.md',
  warnIgnored: true,
});
console.log(results.map(({ errorCount, warningCount }) => ({ errorCount, warningCount })));
```

Keep the original `source` on each result you pass to [`ClaudeLint.outputFixes`](/api/claudelint-class#outputfixes). If you filter results, test `output !== undefined`. An empty string is a valid fix. Include any skill scripts you want to fix in the input to `lintFiles`.

## Review fixes before saving

Start with a clean working tree. Preview the changes and review the findings before applying fixes.

```bash
npx --no claudelint check-all --fix-dry-run
```

When you're ready to write the changes, inspect the diff and run a fresh check.

```bash
npx --no claudelint check-all --fix
git diff
npx --no claudelint check-all --no-cache
```

A save can fail if a file changed, is read-only or has conflicting edits. Earlier files in the batch may already have been saved. Review the diff, resolve the conflict and lint the latest files before trying again.
