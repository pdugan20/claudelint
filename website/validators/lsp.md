---
description: Validate Language Server Protocol configuration for transport settings, language IDs, file extensions, and server commands in Claude Code projects.
---

# LSP Validator

The LSP validator checks Language Server Protocol configuration files for transport settings, language IDs, file extensions, and server commands.

## What It Checks

- Transport configuration (stdio, TCP)
- Language ID format and validity
- File extension format
- Server command format
- Configuration file paths

## Rules

<!--@include: ../data/featured/lsp.md-->

## CLI Usage

```bash
npx --no claudelint validate-lsp
npx --no claudelint validate-lsp --verbose
```

## See Also

- [Claude Code LSP Servers](https://code.claude.com/docs/en/plugins/manifest-reference#lspservers) - Official LSP documentation
- [Configuration](/guide/configuration) - Customize rule severity
