---
description: Use the ClaudeLint class for shared configuration, progress tracking, selective auto-fix, and multiple linting operations. Full method and static API reference.
---

# ClaudeLint Class API

The `ClaudeLint` class is the primary interface for programmatic linting. Use it when you need shared configuration, progress tracking, selective auto-fix, or multiple operations on the same instance.

The constructor rejects unknown rule IDs, invalid severities and invalid rule options. It does not load project rule modules. For projects with custom rules, use the CLI or supply an explicit `config` with built-in rules.

For simple one-off operations, see the [Functional API](./functional-api.md).

## Constructor

### new ClaudeLint(options?)

Pass the same [options](/api/types#claudelintoptions) as the `lint` function and reuse this instance across calls. Set [targets](/guide/configuration#targets) for instruction readers. [Lint results](/api/types#lintresult) include messages and any proposed fixes.

- **Parameters:** `options` ([ClaudeLintOptions](./types.md#claudelintoptions), optional) - Configuration options

```typescript
import { ClaudeLint } from 'claude-code-lint';

const linter = new ClaudeLint({
  fix: true,
  cwd: process.cwd(),
  config: {
    targets: ['claude-code', 'codex'],
    rules: { 'claude-md-size': 'warn' },
  },
});
```

## Instance Methods

### lintFiles()

Lints files matching the provided glob patterns. Each call discovers which instruction files the configured agents read and shares that selection across the batch. Call `lintFiles` again to pick up new instruction files.

If a file cannot be read, its result contains a read error. If your `fix` callback throws, both `lintFiles` and `lintText` reject with the original error.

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

Pass a [virtual file path](/api/types#linttextoptions) to select a validator. A generated filename can match no validator and return no findings. The source stays in memory. Rules can still read referenced files. For an ignored path, `lintText` returns `[]`. Pass `warnIgnored: true` to get one result with a warning instead.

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

Checks the path against `config.ignorePatterns`. Relative filenames start at `cwd`. Relative patterns start at the config file’s directory, or at `cwd` for an inline config. Patterns use Git ignore syntax. `cache/` matches directories at any depth and `/CLAUDE.md` selects the file at the root. A later `!` pattern can include an excluded file. The top-level `ignorePatterns` option controls glob expansion in `lintFiles`. Set `ignore: false` to disable both filters.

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

Writes a result when `output` is defined and differs from `source`. Each result applies only to its own file. Include skill scripts in the input globs to fix them alongside `SKILL.md`.

The method checks the original `source` against the file on disk before applying changes. It also rejects conflicting edits when different paths resolve to the same path on disk. If a source is missing, changed or read-only, it rejects the operation. Run lint again on the current files before retrying.

Each replacement is atomic, but the filesystem offers no lock between the last comparison and replacement. Avoid simultaneous saves. If a later file changes during a batch, the error lists any files already saved.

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

Previews each change without writing to disk. A fix that removes all content maps the file path to an empty string. A result without `output` or with unchanged content has no entry.

If you combine results from several lint runs, both methods accept repeated changes to the same `filePath` only when `source` and `output` match. If either differs, `getFixedContent` throws and `outputFixes` rejects before writing. Run the desired fixes together on the current source to resolve the conflict.

The preview uses the supplied paths without reading the filesystem. You can preview an in-memory result without a `source`. Writing still requires the original source.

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
