---
description: Disable claudelint rules for specific lines, blocks, or entire files using inline HTML comment syntax without changing your global configuration.
---

# Inline Disable Directives

claudelint supports inline comments to disable specific validation rules for parts of your files. Valid rule IDs can be found in the [Rules Reference](/rules/overview) or by running `claudelint list-rules`.

Directives inside inline code or fenced examples have no effect. For a problem in a nested import, place the directive on the import in the file being linted. The message includes the nested file and line.

## Syntax

### Disable Entire File

Disable a specific rule for the entire file:

```markdown
<!-- claudelint-disable-file claude-md-import-missing -->

@non-existent-file.md
@another-missing-file.md
```

Disable all rules for the entire file:

```markdown
<!-- claudelint-disable-file -->

@optional.md
```

### Disable Next Line

Disable a specific rule for the next line only:

```markdown
<!-- claudelint-disable-next-line claude-md-import-missing -->
@non-existent-file.md

This line will still be validated.
```

Disable all rules for the next line:

```markdown
<!-- claudelint-disable-next-line -->
@non-existent-file.md
```

### Disable Current Line

Disable a specific rule on the same line as the comment:

```markdown
@optional.md <!-- claudelint-disable-line claude-md-import-missing -->
```

Disable all rules on the current line:

```markdown
@optional.md <!-- claudelint-disable-line -->
```

### Disable Range

Repeating a disable for the same rule keeps the original start of the range. The next matching enable ends it.

Disable a specific rule for a block of lines:

```markdown
<!-- claudelint-disable claude-md-import-missing -->
@file1.md
@file2.md
@file3.md
<!-- claudelint-enable claude-md-import-missing -->

Validation resumes here.
```

Disable all rules for a block:

```markdown
<!-- claudelint-disable -->
@optional.md
<!-- claudelint-enable -->
```

**Note:** Unclosed disable blocks extend to the end of the file.

## Unused Disable Detection

claudelint can warn about disable directives that don't suppress any violations:

```json
{
  "reportUnusedDisableDirectives": true
}
```

Remove a directive when the underlying issue is fixed. If it still applies, check that the rule ID and the line it covers are correct.

## Best Practices

- **Use sparingly** — if you're disabling rules frequently, consider adjusting your config in `.claudelintrc.json` instead
- **Be specific** — prefer `<!-- claudelint-disable-next-line claude-md-import-missing -->` over `<!-- claudelint-disable-next-line -->` so only the necessary rule is suppressed
- **Document why** — add a comment above the disable explaining the reason:

  ```markdown
  <!-- Imported file will be created by build script -->
  <!-- claudelint-disable-next-line claude-md-import-missing -->
  @generated-content.md
  ```

- **Place close to the violation** — use `disable-next-line` rather than broad range disables
- **Enable `reportUnusedDisableDirectives`** to catch stale disables, especially in CI

## Advanced Examples

### Multiple Rules

A next-line directive covers only the immediately following line. For two findings on the same line, wrap the line in a scoped block for one rule and use a next-line directive for the other. For repeated instances of one rule, use one block.

```markdown
<!-- claudelint-disable claude-md-import-missing -->
@optional-a.md
@optional-b.md
<!-- claudelint-enable claude-md-import-missing -->
```

### Check the scope

Remove the directive from a copy of an example and run `npx --no claudelint check-all --no-cache`. A missing import should produce `claude-md-import-missing`. Restore the directive, add `@still-missing.md` just outside its range and check again. Only the new import should appear.

For troubleshooting inline disables (wrong line numbers, disables not working), see [Troubleshooting](./troubleshooting.md).

## See Also

- [Configuration Guide](/guide/configuration) - Complete configuration reference
- [Rules Reference](/rules/overview) - Available validation rules and their IDs
