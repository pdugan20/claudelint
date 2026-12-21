---
description: Use the ClaudeLint class for shared configuration, progress tracking, selective auto-fix, and multiple linting operations. Full method and static API reference.
---

# ClaudeLint Class API

Reuse a `ClaudeLint` instance for shared configuration, progress tracking or selective fixes. For one-off checks, see the [Functional API](./functional-api.md).

The constructor rejects unknown rule IDs, invalid severities and invalid options. Use the CLI for custom rules.

## Constructor

### new ClaudeLint(options?)

- **Parameters:** `options` ([ClaudeLintOptions](./types.md#claudelintoptions), optional) - Configuration options

```typescript
import { ClaudeLint } from 'claude-code-lint';

const linter = new ClaudeLint({
  fix: true,
  cwd: process.cwd(),
  config: {
    rules: { 'claude-md-size': 'warn' },
  },
});
```

## Instance Methods

### lintFiles()

Lints files matching the provided glob patterns.

Unreadable files produce error results. If `fix` throws, `lintFiles` and `lintText` reject with that error.

- **Parameters:** `patterns` (`string[]`) - Glob patterns to match files
- **Returns:** [`LintResult[]`](./types.md#lintresult) - One result per matched file

::: code-group

```typescript [Signature]
async lintFiles(patterns: string[]): Promise<LintResult[]>
```

```typescript [Example]
import { ClaudeLint } from 'claude-code-lint';

const linter = new ClaudeLint();
const results = await linter.lintFiles(['**/*.md', '!node_modules/**']);

for (const result of results) {
  console.log(`${result.filePath}: ${result.errorCount} errors, ${result.warningCount} warnings`);
}
```

:::

### lintText()

Supply a [virtual path](/api/types#linttextoptions) to select a validator. Rules can read referenced files. Ignored paths return `[]` unless `warnIgnored: true` requests a warning.

- **Parameters:** `code` (`string`) - The text content to lint; `options` ([LintTextOptions](./types.md#linttextoptions), optional) - The `filePath` option determines which validators run
- **Returns:** [`LintResult[]`](./types.md#lintresult)

::: code-group

```typescript [Signature]
async lintText(code: string, options?: LintTextOptions): Promise<LintResult[]>
```

```typescript [Example]
import { ClaudeLint } from 'claude-code-lint';

const linter = new ClaudeLint();
const results = await linter.lintText('# CLAUDE.md\n\nMy instructions', {
  filePath: 'CLAUDE.md',
});
```

:::

### loadFormatter()

Loads a formatter by name or path.

- **Parameters:** `nameOrPath` (`string`) - Built-in name (`stylish`, `json`, `compact`, `sarif`, `github`) or path to custom formatter
- **Returns:** [`Formatter`](./formatters.md)

::: code-group

```typescript [Signature]
async loadFormatter(nameOrPath: string): Promise<Formatter>
```

```typescript [Example]
import { ClaudeLint } from 'claude-code-lint';

const linter = new ClaudeLint();
const results = await linter.lintFiles(['CLAUDE.md']);
const formatter = await linter.loadFormatter('stylish');
console.log(formatter.format(results));
```

:::

### calculateConfigForFile()

Calculates the effective configuration for a specific file, including overrides.

- **Parameters:** `filePath` (`string`) - Path to the file
- **Returns:** [`ClaudeLintConfig`](./types.md#claudelintconfig) - Resolved config with overrides applied

::: code-group

```typescript [Signature]
async calculateConfigForFile(filePath: string): Promise<ClaudeLintConfig>
```

```typescript [Example]
import { ClaudeLint } from 'claude-code-lint';

const linter = new ClaudeLint();
const config = await linter.calculateConfigForFile('skills/test-skill/SKILL.md');
console.log('Active rules:', config.rules);
```

:::

### isPathIgnored()

Check `config.ignorePatterns` using Git ignore syntax. Files resolve from `cwd` and patterns from the config directory (`cwd` for inline config). The top-level `ignorePatterns` filters `lintFiles` globs. Set `ignore: false` to disable both filters.

- **Parameters:** `filePath` (`string`) - Path to check
- **Returns:** `boolean`

::: code-group

```typescript [Signature]
isPathIgnored(filePath: string): boolean
```

```typescript [Example]
import { ClaudeLint } from 'claude-code-lint';

const linter = new ClaudeLint();
if (linter.isPathIgnored('node_modules/package/file.md')) {
  console.log('File is ignored');
}
```

:::

### getRulesMetaForResults()

Extracts rule metadata for all rules referenced in lint results.

- **Parameters:** `results` (`LintResult[]`) - Lint results to extract rule info from
- **Returns:** `Map<string, RuleMetadata>`

::: code-group

```typescript [Signature]
getRulesMetaForResults(results: LintResult[]): Map<string, RuleMetadata>
```

```typescript [Example]
import { ClaudeLint } from 'claude-code-lint';

const linter = new ClaudeLint();
const results = await linter.lintFiles(['CLAUDE.md']);
const rulesUsed = linter.getRulesMetaForResults(results);
for (const [ruleId, meta] of rulesUsed) {
  console.log(`${ruleId}: ${meta.description} (${meta.category})`);
}
```

:::

### getRules()

Gets metadata for all registered rules.

- **Returns:** `Map<string, RuleMetadata>`

::: code-group

```typescript [Signature]
getRules(): Map<string, RuleMetadata>
```

```typescript [Example]
import { ClaudeLint } from 'claude-code-lint';

const linter = new ClaudeLint();
const allRules = linter.getRules();
console.log(`Total rules: ${allRules.size}`);
```

:::

## Static Methods

### outputFixes()

Write changed `output` to each result’s own file. Include skill scripts in the input globs to fix them alongside `SKILL.md`.

Writes require the original `source`, a matching file on disk and no conflicting edits to that file. Lint again after any changes.

Replacements are atomic per file. Avoid concurrent saves between the final comparison and replacement. On a partial failure, the error lists files already saved.

- **Parameters:** `results` (`LintResult[]`) - Results from a lint run with `fix: true`

::: code-group

```typescript [Signature]
static async outputFixes(results: LintResult[]): Promise<void>
```

```typescript [Example]
import { ClaudeLint } from 'claude-code-lint';

const linter = new ClaudeLint({ fix: true });
const results = await linter.lintFiles(['**/*.md']);
await ClaudeLint.outputFixes(results);
```

:::

### getFixedContent()

Preview changes in memory. Empty strings represent fixes that remove all content. Unchanged files are omitted.

Both methods reject conflicting `source` or `output` values for the same `filePath` before writing. Run the fixes together to resolve conflicts.

Unlike `outputFixes`, previews can omit `source`.

- **Parameters:** `results` (`LintResult[]`) - Results from a lint run with `fix: true`
- **Returns:** `Map<string, string>` - Map of file path to fixed content

::: code-group

```typescript [Signature]
static getFixedContent(results: LintResult[]): Map<string, string>
```

```typescript [Example]
import { ClaudeLint } from 'claude-code-lint';

const linter = new ClaudeLint({ fix: true });
const results = await linter.lintFiles(['.agents/skills/*/SKILL.md']);
const fixes = ClaudeLint.getFixedContent(results);
for (const [filePath, fixedContent] of fixes) {
  console.log(`Fixed: ${filePath}`);
}
```

:::

### getErrorResults()

Filters results to only those containing errors.

- **Parameters:** `results` (`LintResult[]`) - Results to filter
- **Returns:** `LintResult[]`

::: code-group

```typescript [Signature]
static getErrorResults(results: LintResult[]): LintResult[]
```

```typescript [Example]
import { ClaudeLint } from 'claude-code-lint';

const linter = new ClaudeLint();
const results = await linter.lintFiles(['CLAUDE.md']);
const errors = ClaudeLint.getErrorResults(results);
if (errors.length > 0) process.exit(1);
```

:::

### getWarningResults()

Filters results to only those containing warnings.

- **Parameters:** `results` (`LintResult[]`) - Results to filter
- **Returns:** `LintResult[]`

::: code-group

```typescript [Signature]
static getWarningResults(results: LintResult[]): LintResult[]
```

```typescript [Example]
import { ClaudeLint } from 'claude-code-lint';

const linter = new ClaudeLint();
const results = await linter.lintFiles(['CLAUDE.md']);
const warnings = ClaudeLint.getWarningResults(results);
console.log(`${warnings.length} files with warnings`);
```

:::

### findConfigFile()

Finds the nearest configuration file by walking up the directory tree.

- **Parameters:** `cwd` (`string`) - Directory to start searching from
- **Returns:** `string | null`

::: code-group

```typescript [Signature]
static findConfigFile(cwd: string): string | null
```

```typescript [Example]
import { ClaudeLint } from 'claude-code-lint';

const configPath = ClaudeLint.findConfigFile(process.cwd());
if (configPath) console.log(`Found config: ${configPath}`);
```

:::

### getVersion()

Returns the claudelint version string.

- **Returns:** `string`

```typescript
import { ClaudeLint } from 'claude-code-lint';

console.log(ClaudeLint.getVersion());
```

## See Also

- [Functional API](./functional-api.md) - Stateless convenience functions
- [Types](./types.md) - Complete TypeScript type reference
- [Formatters](./formatters.md) - Built-in and custom formatters
- [Recipes](./recipes.md) - Practical usage patterns and examples
