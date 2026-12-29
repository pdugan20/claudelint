---
description: Trace a claudelint command from argument parsing through file discovery, caching, validation and reporting.
---

# Internals

Use this guide to trace a CLI run in the source. For supported commands, flags and output, see the [CLI reference](/guide/cli-reference). For an application that embeds claudelint, start with the [Node.js API](/api/overview).

## Parallel validation

[`check-all`](https://github.com/pdugan20/claudelint/blob/main/src/cli/commands/check-all.ts) reads the enabled validators from the registry. It starts a [`runValidator`](https://github.com/pdugan20/claudelint/blob/main/src/utils/reporting/reporting.ts) call for each and waits for the group with `Promise.all()`. Each call returns a result and duration. The command combines them in registry order.

The summary counts files and categories from each active validator’s scan metadata. A skipped category contributes neither. To investigate a missing file, use `npx --no claudelint check-all --verbose` and compare the discovered paths with the [file index](/guide/file-discovery).

## Caching

On a normal project run, the reporter asks each validator to discover files before it checks the [validation cache](https://github.com/pdugan20/claudelint/blob/main/src/utils/cache.ts). A usable entry must match all of the following.

- The CLI version, validator name, configuration, config directory, cache strategy and file scope match the cache key. A check limited to changed files has a different scope from a full run.
- The discovered file list still matches. Adding or removing a file can change which rules should run.
- File and dependency fingerprints still match. Changing an ignore file, adding a plugin manifest or creating a missing import can all change the result.

The default `metadata` strategy compares file identity, mode, size and timestamps. `--cache-strategy content` hashes file contents and checks the file mode and resolved path. Both strategies check symlink metadata and use metadata for directories.

The reporter tracks inputs from discovery through validation. It skips the cache write if discovery fails or an input changes during the check. A digest ties each saved report to its index entry, so a concurrent write can cause a cache miss. Fixes, fix previews and checks with project rules bypass the cache. See [caching in CI](/integrations/ci#caching) and [Node.js option support](/api/types#claudelintoptions).

## CLI implementation

[`src/cli.ts`](https://github.com/pdugan20/claudelint/blob/main/src/cli.ts) sets up Commander and parses arguments. [`registerCommands`](https://github.com/pdugan20/claudelint/blob/main/src/cli/commands/index.ts) provides the command list. The [docs check](https://github.com/pdugan20/claudelint/blob/main/scripts/check/docs-samples.ts) uses those registrations to verify examples and option tables without running arbitrary Markdown as shell commands.

To change a flag shared by `validate-*` commands, start with the [option builders](https://github.com/pdugan20/claudelint/blob/main/src/cli/utils/option-builders.ts) and the [validator command factory](https://github.com/pdugan20/claudelint/blob/main/src/cli/commands/validator-commands.ts). Update the [individual validators reference](/guide/cli-reference#individual-validators), then exercise both the affected command and `check-all`. Their [warning thresholds](/guide/cli-reference#exit-codes) differ.

## Diagnostic collection

[`DiagnosticCollector`](https://github.com/pdugan20/claudelint/blob/main/src/utils/diagnostics/collector.ts) records a message, severity and source with optional context and a code. Callers can inspect warnings or errors separately. Keeping these messages out of the output stream lets a consumer parse a [machine-readable report](/guide/cli-reference#output-streams).
