---
description: Practical code examples for claudelint progress tracking, selective auto-fix, configuration inspection, and custom formatters.
---

# Recipes

Practical examples for claudelint integration scenarios that go beyond basic API usage. For API fundamentals, see the [ClaudeLint Class](./claudelint-class.md) or [Functional API](./functional-api.md) reference.

## Configuration Inspector

Inspect the resolved configuration and ignore status. `getFileInfo` lists the validators that match the path. For the full set of patterns, see [file discovery](/guide/file-discovery).

```typescript
import { resolveConfig, getFileInfo } from 'claude-code-lint';

const path = 'CLAUDE.md';
const [config, info] = await Promise.all([resolveConfig(path), getFileInfo(path)]);
console.log('Ignored:', info.ignored);
console.log('Matching validators:', info.validators);
console.log('Configured rules:', config.rules ?? {});
```

## Progress Tracking

Monitor linting progress with callbacks:

```typescript
import { ClaudeLint } from 'claude-code-lint';

const linter = new ClaudeLint({
  onStart: (fileCount) => {
    console.log(`Starting validation of ${fileCount} files`);
  },
  onProgress: (file, index, total) => {
    const percent = Math.round((index / total) * 100);
    console.log(`[${percent}%] ${file}`);
  },
  onComplete: (results) => {
    const totalErrors = results.reduce((sum, r) => sum + r.errorCount, 0);
    console.log(`Completed with ${totalErrors} total errors`);
  },
});

await linter.lintFiles(['**/*.md']);
```

## Selective Auto-fix

Apply only [skill name fixes](/rules/skills/skill-name-directory-mismatch). The predicate must return a boolean for every message. `outputFixes` **writes the changes**. Omit that line and inspect `ClaudeLint.getFixedContent(results)` for a preview.

```typescript
import { ClaudeLint } from 'claude-code-lint';

const linter = new ClaudeLint({
  fix: (message) => message.ruleId === 'skill-name-directory-mismatch',
});

const results = await linter.lintFiles(['.agents/skills/*/SKILL.md']);
await ClaudeLint.outputFixes(results);
```

## Custom Formatters

For a basic custom formatter example, see [Formatters](./formatters.md#custom-formatters).

### Group-by-Rule Formatter

Groups all violations by rule ID instead of by file — useful for identifying the most common issues across a project:

```typescript
// formatters/by-rule.ts
import type { Formatter, LintResult } from 'claude-code-lint';

interface Violation {
  file: string;
  line: number;
  message: string;
  severity: string;
}

const byRuleFormatter: Formatter = {
  format(results: LintResult[]): string {
    const byRule = new Map<string, Violation[]>();

    for (const result of results) {
      for (const msg of result.messages) {
        const ruleId = msg.ruleId || 'unknown';
        if (!byRule.has(ruleId)) byRule.set(ruleId, []);
        byRule.get(ruleId)!.push({
          file: result.filePath,
          line: msg.line ?? 0,
          message: msg.message,
          severity: msg.severity,
        });
      }
    }

    let output = '';
    for (const [ruleId, violations] of byRule) {
      output += `${ruleId} (${violations.length} violations)\n`;
      for (const v of violations) {
        output += `  [${v.severity}] ${v.file}:${v.line} - ${v.message}\n`;
      }
      output += '\n';
    }

    return output;
  }
};

export default byRuleFormatter;
```

## See Also

- [ClaudeLint Class](./claudelint-class.md) - Full class API reference
- [Functional API](./functional-api.md) - Stateless convenience functions
- [Formatters](./formatters.md) - Built-in formatter reference
