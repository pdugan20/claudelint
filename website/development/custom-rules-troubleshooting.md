---
description: Find out why a local rule did not load, did not report a problem or could not apply a fix.
---

# Troubleshoot a custom rule

Start with a known input. The [quick start](/development/custom-rules#testing) has a skill that should trigger one warning, plus the change that clears it.

## Rule not loading

In a project you trust, run the check from the directory containing `.claudelint/rules/`. Checking a project runs its local rule code.

```bash
npx --no claudelint check-all --verbose --no-cache
```

Read the load messages before looking at the findings. Check the extension (`.ts` or `.js`), the named `rule` export and the [metadata category](/development/custom-rules#valid-categories). Test and declaration files are skipped. The internal loader is outside the public API.

## Rule ID conflicts

Use a unique lowercase, hyphenated ID such as `team-require-owner`. Check built-in IDs with `npx --no claudelint list-rules` and compare local IDs under `.claudelint/rules/`.

## TypeScript errors

See [package requirements](/development/custom-rules#quick-start) if the compiler cannot find `Rule` or `RuleContext`. Annotating the rule object with `Rule` also types the `validate` callback. For a separate function, annotate its argument.

```typescript
import type { RuleContext } from 'claude-code-lint';
import { hasHeading } from 'claude-code-lint/utils';

export function checkOwner(context: RuleContext) {
  if (!hasHeading(context.fileContent, 'Owner', 2)) {
    context.report({ message: 'Add an Owner heading' });
  }
}
```

## Rule not executing

Confirm the rule loaded, the configuration enables its ID and the [input path](/guide/file-discovery) belongs to its category. Check ignored paths, file overrides and inline disables. For instruction files, confirm [targets](/guide/configuration#targets). A clean summary for zero files does not exercise the rule.

## Helper functions not found

Install `claude-code-lint` in the project and import helpers from `claude-code-lint/utils`. Use the [helper reference](/development/helper-library) for signatures. Avoid relative imports into claudelint's source tree.

## Auto-fix not working

Set `meta.fixable` to `true`. A `fix` string is a suggestion. To change a file, supply `autoFix` with the rule ID, file path, description, replacement text and a zero-based character range. Check for overlapping edits. [See a complete example](/development/custom-rules-examples#auto-fix).

```bash
npx --no claudelint check-all --fix-dry-run
```

## Regex issues

Test the pattern with a matching line and a nearby line that should pass. [`findLinesMatching`](/development/helper-library#pattern-matching) returns the line number, full line text and matched substring. Report the one-based line number.

## Frontmatter parsing

Read `context.frontmatter` when present. Frontmatter belongs at the start of the file. Check both YAML delimiters and handle missing optional fields.

## File existence checks

Resolve file references from the input’s directory. This example checks for a file beside the input.

```typescript
import { dirname, join } from 'node:path';
import type { RuleContext } from 'claude-code-lint';
import { fileExists } from 'claude-code-lint/utils';

export async function checkReadme(context: RuleContext) {
  const path = join(dirname(context.filePath), 'README.md');
  if (!(await fileExists(path))) {
    context.report({ message: 'README.md not found' });
  }
}
```

## Async/await errors

Return a promise from `validate` when using asynchronous helpers. Await `fileExists` and `readFileContent` before using the result. Check for `null` before parsing a file.

## Performance issues

Filter by filename before reading other files. Reuse `context.frontmatter`, `context.bodyContent` and `context.contentWithoutCode` where applicable. Compare repeated checks of the same fixture with `--no-cache --timing`.

## Debugging tips

Change one condition at a time. If you can reproduce the problem with the [example rule](/development/custom-rules), include the CLI version, a minimal input, the rule and the exact command in your report.
