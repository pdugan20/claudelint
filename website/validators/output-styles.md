---
description: Validate Claude Code output style definitions for name consistency, directory matching, and required guidelines content using claudelint's Output Styles validator.
---

# Claude Code output styles

Check the frontmatter and body of [output style files](/api/schemas/output-styles). Use a flat file such as `.claude/output-styles/concise.md` or a plugin’s `output-styles/concise.md`.

## What it checks

The recommended preset leaves style conventions off. You can [set a minimum body length](/rules/output-styles/output-style-body-too-short), ask for a guidelines section or check naming in legacy directories.

## Rules

<!--@include: ../data/featured/output-styles.md-->

## CLI usage

```bash
npx claudelint validate-output-styles
```

## See Also

- [Claude Code Output Styles](https://code.claude.com/docs/en/output-styles) - Official output styles documentation
- [Configuration](/guide/configuration) - Customize rule severity
