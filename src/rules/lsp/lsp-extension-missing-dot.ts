/**
 * Rule: lsp-extension-missing-dot
 *
 * Validates that extension mappings start with a dot
 *
 * File extensions must start with a dot (e.g., ".ts") to be recognized
 * correctly by the LSP system.
 */

import { Rule, RuleContext } from '../../types/rule';
import { safeParseJSON } from '../../utils/formats/json';
import { hasProperty, isObject } from '../../utils/type-guards';

export const rule: Rule = {
  meta: {
    id: 'lsp-extension-missing-dot',
    name: 'LSP Extension Missing Dot',
    description: 'LSP extension mappings must start with a dot',
    category: 'LSP',
    severity: 'error',
    fixable: false,
    deprecated: false,
    since: '0.2.0',
    docUrl: 'https://claudelint.com/rules/lsp/lsp-extension-missing-dot',
    docs: {
      recommended: true,
      summary: 'Ensures file extension mappings in LSP config start with a dot.',
      rationale:
        'Extensions without a leading dot fail to match files, preventing language server features from activating.',
      details:
        'In `lsp.json`, each key in `extensionToLanguage` must start with a dot. A key such as ' +
        '`ts` can prevent the language server from matching TypeScript files, so features such ' +
        'as completion and diagnostics may be unavailable.',
      examples: {
        incorrect: [
          {
            description: 'Extension keys missing the leading dot',
            code:
              '{\n' +
              '  "typescript-server": {\n' +
              '    "command": "/usr/bin/tsserver",\n' +
              '    "extensionToLanguage": {\n' +
              '      "ts": "typescript",\n' +
              '      "tsx": "typescriptreact"\n' +
              '    }\n' +
              '  }\n' +
              '}',
            language: 'json',
          },
        ],
        correct: [
          {
            description: 'Extension keys with leading dot',
            code:
              '{\n' +
              '  "typescript-server": {\n' +
              '    "command": "/usr/bin/tsserver",\n' +
              '    "extensionToLanguage": {\n' +
              '      ".ts": "typescript",\n' +
              '      ".tsx": "typescriptreact"\n' +
              '    }\n' +
              '  }\n' +
              '}',
            language: 'json',
          },
        ],
      },
      howToFix: 'Add the leading dot to each extension key, for example `.ts` or `.py`.',
      relatedRules: ['lsp-language-id-empty', 'lsp-language-id-not-lowercase'],
    },
  },
  validate: (context: RuleContext) => {
    const { filePath, fileContent } = context;

    // Only validate lsp.json files
    if (!filePath.endsWith('lsp.json')) {
      return;
    }

    const config = safeParseJSON(fileContent);
    if (!isObject(config)) {
      return; // Invalid JSON
    }

    // Check each server's extensionToLanguage mapping
    for (const [_serverName, serverConfig] of Object.entries(config)) {
      if (!isObject(serverConfig)) {
        continue;
      }

      if (
        !hasProperty(serverConfig, 'extensionToLanguage') ||
        !isObject(serverConfig.extensionToLanguage)
      ) {
        continue;
      }

      // Check each extension in this server's mapping
      for (const extension of Object.keys(serverConfig.extensionToLanguage)) {
        if (!extension.startsWith('.')) {
          context.report({
            message: `Extension "${extension}" missing leading dot`,
          });
        }
      }
    }
  },
};
