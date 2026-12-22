---
description: "File path referenced in CLAUDE.md does not exist"
---

# claude-md-file-reference-invalid

<RuleHeader description="File path referenced in CLAUDE.md does not exist" severity="warn" :fixable="false" :configurable="false" category="CLAUDE.md" />

<llm-only>

Severity: warn · Recommended: warn · Fixable: no · Configurable: no

</llm-only>

[Project instructions](/validators/claude-md) · Enabled in recommended

## Rule Details

Relative paths in inline code and Bash or shell code blocks can point to missing files. claudelint checks both the instruction file’s directory and the project root. A match in either location passes.

The check skips absolute paths, URLs, globs, template variables, version strings and common build outputs.

### Incorrect

Inline code referencing a file that does not exist

```markdown
# Project Setup

Configuration is in `src/config/settigns.ts` (check for typos).
```

Bash code block referencing a non-existent script

````markdown
# Testing

```bash
./scripts/run-tets.sh
```
````

### Correct

Inline code referencing a file that exists

```markdown
# Project Setup

Configuration is in `src/config/settings.ts`.
```

Bash code block referencing an existing script

````markdown
# Testing

```bash
./scripts/run-tests.sh
```
````

## How To Fix

Correct the path relative to the instruction file or project root. Remove references to files that were intentionally deleted.

## When Not To Use It

Disable this rule if your CLAUDE.md intentionally references files that will be generated later (e.g., build outputs) or if you reference example paths that are illustrative rather than literal.

## Related Rules

- [`claude-md-file-not-found`](/rules/claude-md/claude-md-file-not-found)
- [`claude-md-npm-script-not-found`](/rules/claude-md/claude-md-npm-script-not-found)

## Resources

- [Rule Implementation](https://github.com/pdugan20/claudelint/blob/main/src/rules/claude-md/claude-md-file-reference-invalid.ts)
- [Rule Tests](https://github.com/pdugan20/claudelint/blob/main/tests/rules/claude-md/claude-md-file-reference-invalid.test.ts)

## Version

Available since: v0.2.0
