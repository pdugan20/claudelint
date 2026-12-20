---
description: Choose and configure claudelint output formatters. Covers built-in stylish, json, compact, sarif, and github formats, plus how to create custom formatters.
---

# Formatters

Formatters transform lint results into human-readable or machine-parseable output.

## Built-in Formatters

These are excerpts for the [first check](/guide/getting-started#resolve-a-finding). The project directory is shortened to `/project`.

### stylish

Group findings by file in the terminal.

```text
AGENTS.md
  -  warning  File has 34010 bytes; Codex reads up to 32768  claude-md-codex-size

CLAUDE.md
  2:0  error  Imported file not found: missing.md  claude-md-import-missing
```

### json

The Node.js formatter serializes an array of [`LintResult`](/api/types#lintresult) objects. Each contains a file path, messages and counts. This excerpt shows selected fields for one file.

```json
[
  {
    "filePath": "/project/CLAUDE.md",
    "messages": [
      {
        "ruleId": "claude-md-import-missing",
        "severity": "error",
        "message": "Imported file not found: missing.md",
        "line": 2
      }
    ],
    "errorCount": 1,
    "warningCount": 0
  }
]
```

[CLI JSON](/guide/cli-reference#output-streams) groups findings by validator in an object. Use `validators[].errors` and `validators[].warnings` there.

### compact

Write one line per finding for log files.

```text
/project/CLAUDE.md:2:0: Error - Imported file not found: missing.md (claude-md-import-missing)
```

### sarif

Produce a report for code scanning or a SARIF viewer. See the [report structure](/integrations/sarif#output-structure) for a sample result.

If the linter uses a different working directory from the calling process, SARIF and GitHub reports use absolute paths. Inside `GITHUB_WORKSPACE`, both use paths relative to the workspace root so a finding in `packages/docs/CLAUDE.md` points to that package.

### github

Emit GitHub Actions annotations without a separate upload step. See [the workflow example](/integrations/ci#basic-setup).

```text
::error file=/project/CLAUDE.md,line=2,title=claude-md-import-missing::Imported file not found: missing.md
```

## Loading Formatters

### Class API

```typescript
import { ClaudeLint } from 'claude-code-lint';

const linter = new ClaudeLint();
const results = await linter.lintFiles(['**/*.md']);

const formatter = await linter.loadFormatter('stylish');
console.log(formatter.format(results));
```

### Functional API

```typescript
import { lint, formatResults } from 'claude-code-lint';

const results = await lint(['**/*.md']);
const output = await formatResults(results, 'json');
```

## Custom Formatters

Custom formatters must implement the [Formatter](./types.md#formatter) interface:

```typescript
interface Formatter {
  format(results: LintResult[]): string;
}
```

You can also extend [BaseFormatter](./types.md#baseformatter) for access to `getRelativePath()` and `getSummary()` helpers.

### Basic Example

```typescript
// formatters/summary.ts
import type { Formatter, LintResult } from 'claude-code-lint';

const summaryFormatter: Formatter = {
  format(results: LintResult[]): string {
    const totalErrors = results.reduce((sum, r) => sum + r.errorCount, 0);
    const totalWarnings = results.reduce((sum, r) => sum + r.warningCount, 0);
    return `${results.length} files checked: ${totalErrors} errors, ${totalWarnings} warnings`;
  }
};

export default summaryFormatter;
```

Compile the example to `./formatters/summary.js`. Then pass that path to `loadFormatter` or `formatResults`.

```typescript
import { lint, formatResults } from 'claude-code-lint';

const results = await lint(['CLAUDE.md']);
console.log(await formatResults(results, './formatters/summary.js'));
```

For a more advanced custom formatter example (group-by-rule), see [Recipes](./recipes.md#custom-formatters).

## Choosing a Formatter

| Use Case | Formatter |
|----------|-----------|
| Terminal display | `stylish` |
| CI/CD artifacts | `json` or `sarif` |
| GitHub Code Scanning | `sarif` |
| GitHub Actions PR annotations | `github` |
| Log files | `compact` |
| Programmatic parsing | `json` |
| Custom reporting | [Create a custom formatter](./recipes.md#custom-formatters) |

## See Also

- [ClaudeLint Class](./claudelint-class.md) - `loadFormatter()` method
- [Functional API](./functional-api.md) - `formatResults()` function
- [Types](./types.md#formatter-types) - Formatter, BaseFormatter, FormatterOptions types
- [Recipes](./recipes.md#custom-formatters) - Custom formatter examples
