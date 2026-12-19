---
description: Explore the claudelint programmatic API. Compare the functional API and ClaudeLint class to choose the right style for build scripts, CI pipelines, and IDE integrations.
---

# Node.js API

Use `claude-code-lint` to integrate validation into a script, editor or build tool. To look up a field in a file the linter reads, see [file schemas](/api/schemas).

## Quick start

In a project with both instruction files, you can select both [readers](/guide/configuration#targets) explicitly. Use TypeScript or an ES module for examples with top-level `await`.

```typescript
import { lint, formatResults } from 'claude-code-lint';

const results = await lint(['CLAUDE.md', 'AGENTS.md'], {
  config: { targets: ['claude-code', 'codex'] },
});
console.log(await formatResults(results));
```

An explicit `config` overrides configuration file discovery. Omit it to use the project configuration. Inspect each [result](/api/types#lintresult) for messages.

## Choosing an API Style

claudelint offers two API styles. Both provide the same core linting functionality.

### Functional API

Stateless, one-call convenience functions. Each call creates a fresh `ClaudeLint` instance internally.

```typescript
import { lint, formatResults } from 'claude-code-lint';

const results = await lint(['**/*.md']);
const output = await formatResults(results);
```

Best for: build scripts, pre-commit hooks, CI pipelines, quick validation checks.

### ClaudeLint Class

Stateful instance you configure once and reuse across multiple operations.

```typescript
import { ClaudeLint } from 'claude-code-lint';

const linter = new ClaudeLint({
  onProgress: (file, i, total) => console.log(`[${i}/${total}] ${file}`),
});

const results = await linter.lintFiles(['**/*.md']);
const formatter = await linter.loadFormatter('stylish');
console.log(formatter.format(results));
```

Best for: IDE integrations, watch mode, custom progress tracking, selective auto-fix, reusing configuration across multiple operations.

### At a Glance

| Capability | Functional API | ClaudeLint Class |
|---|---|---|
| Lint files | `lint(patterns)` | `linter.lintFiles(patterns)` |
| Lint text | `lintText(code)` | `linter.lintText(code)` |
| Format results | `formatResults(results)` | `linter.loadFormatter(name)` |
| Resolve config | `resolveConfig(path)` | `linter.calculateConfigForFile(path)` |
| File info | `getFileInfo(path)` | `linter.isPathIgnored(path)` |
| Progress callbacks | Yes (via `LintOptions`) | Yes |
| Fix predicates | Yes | Yes |
| Shared configuration | No (new instance per call) | Yes |
| Static utilities | N/A | `outputFixes`, `getErrorResults`, etc. |

## API Sections

- [ClaudeLint Class](/api/claudelint-class) - Full class-based API reference
- [Functional API](/api/functional-api) - Stateless convenience functions
- [Types](/api/types) - TypeScript type definitions
- [Schemas](/api/schemas) - Fields in supported files
- [Formatters](/api/formatters) - Built-in and custom formatters
- [Recipes](/api/recipes) - Practical usage patterns and examples
