---
description: Validate Language Server Protocol configuration for transport settings, language IDs, file extensions, and server commands in Claude Code projects.
---

# LSP Validator

Check language server definitions in a Claude Code project’s `.claude/lsp.json` or a plugin’s `.lsp.json`.

## What It Checks

- Transport configuration (stdio, TCP)
- Language ID format and validity
- File extension format
- Server command existence
- Configuration file paths

## Rules

<!--@include: ../data/featured/lsp.md-->

## CLI usage

```bash
npx claudelint validate-lsp
```

## See Also

- [Claude Code LSP Servers](https://code.claude.com/docs/en/plugins/manifest-reference#lspservers) - Official LSP documentation
- [Configuration](/guide/configuration) - Customize rule severity
