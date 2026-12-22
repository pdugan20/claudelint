---
description: "LSP extension mappings must start with a dot"
---

# lsp-extension-missing-dot

<RuleHeader description="LSP extension mappings must start with a dot" severity="error" :fixable="false" :configurable="false" category="LSP" />

<llm-only>

Severity: error · Recommended: error · Fixable: no · Configurable: no

</llm-only>

[Claude Code LSP](/validators/lsp) · Enabled in recommended

## Rule Details

In `lsp.json`, each key in `extensionToLanguage` must start with a dot. A key such as `ts` can prevent the language server from matching TypeScript files, so features such as completion and diagnostics may be unavailable.

### Incorrect

Extension keys missing the leading dot

```json
{
  "typescript-server": {
    "command": "/usr/bin/tsserver",
    "extensionToLanguage": {
      "ts": "typescript",
      "tsx": "typescriptreact"
    }
  }
}
```

### Correct

Extension keys with leading dot

```json
{
  "typescript-server": {
    "command": "/usr/bin/tsserver",
    "extensionToLanguage": {
      ".ts": "typescript",
      ".tsx": "typescriptreact"
    }
  }
}
```

## How To Fix

Add the leading dot to each extension key, for example `.ts` or `.py`.

## Related Rules

- [`lsp-language-id-empty`](/rules/lsp/lsp-language-id-empty)
- [`lsp-language-id-not-lowercase`](/rules/lsp/lsp-language-id-not-lowercase)

## Resources

- [Rule Implementation](https://github.com/pdugan20/claudelint/blob/main/src/rules/lsp/lsp-extension-missing-dot.ts)
- [Rule Tests](https://github.com/pdugan20/claudelint/blob/main/tests/rules/lsp/lsp-extension-missing-dot.test.ts)

## Version

Available since: v0.2.0
