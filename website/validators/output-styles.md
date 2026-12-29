---
description: Validate Claude Code output style definitions for name consistency, directory matching, and required guidelines content using claudelint's Output Styles validator.
---

# Output Styles Validator

The Output Styles validator checks Claude Code output style definitions for name validation and content requirements.

## What It Checks

- Markdown frontmatter schema
- Name and directory consistency
- Guidelines content requirements

## Rules

<!--@include: ../data/featured/output-styles.md-->

## CLI Usage

```bash
npx --no claudelint validate-output-styles
npx --no claudelint validate-output-styles --verbose
```

## See Also

- [Claude Code Output Styles](https://code.claude.com/docs/en/output-styles) - Official output styles documentation
- [Configuration](/guide/configuration) - Customize rule severity
