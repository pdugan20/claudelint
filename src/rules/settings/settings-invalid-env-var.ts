/**
 * Rule: settings-invalid-env-var
 *
 * Validates environment variable format in settings.json and settings.local.json.
 */

import { Rule } from '../../types/rule';
import { readSettings } from '../../utils/validators/settings';
import { isObject } from '../../utils/type-guards';

// Regex pattern for environment variable name validation (POSIX: starts with letter or underscore)
const ENV_VAR_NAME_PATTERN = /^[A-Z_][A-Z0-9_]*$/;

/**
 * Validates environment variable names and values
 */
export const rule: Rule = {
  meta: {
    id: 'settings-invalid-env-var',
    name: 'Settings Invalid Env Var',
    description: 'Settings environment variables need valid names and nonblank values',
    category: 'Settings',
    severity: 'warn',
    fixable: false,
    deprecated: false,
    since: '0.2.0',
    docUrl: 'https://claudelint.com/rules/settings/settings-invalid-env-var',
    docs: {
      recommended: true,
      summary: 'Validates environment variable naming and detects potential hardcoded secrets.',
      rationale:
        'Malformed env var names fail silently at runtime; hardcoded secrets risk accidental exposure in version control.',
      details:
        'In `settings.json` and `settings.local.json`, `env` names must start with an ' +
        'uppercase letter or underscore. Later characters may also include digits. Blank ' +
        'values trigger a warning.\n\n' +
        'For names containing `secret`, `key`, `token` or `password`, literal values longer ' +
        'than ten characters can trigger a possible-secret warning.',
      examples: {
        incorrect: [
          {
            description: 'Lowercase env var name and empty value',
            code:
              '{\n' +
              '  "env": {\n' +
              '    "myApiUrl": "https://api.example.com",\n' +
              '    "EMPTY_VAR": ""\n' +
              '  }\n' +
              '}',
            language: 'json',
          },
          {
            description: 'Hardcoded secret value',
            code:
              '{\n' +
              '  "env": {\n' +
              '    "API_SECRET_KEY": "sk-abc123def456ghi789"\n' +
              '  }\n' +
              '}',
            language: 'json',
          },
        ],
        correct: [
          {
            description: 'Proper env var naming with variable expansion for secrets',
            code:
              '{\n' +
              '  "env": {\n' +
              '    "API_URL": "https://api.example.com",\n' +
              '    "API_SECRET_KEY": "${CLAUDE_API_KEY}"\n' +
              '  }\n' +
              '}',
            language: 'json',
          },
        ],
      },
      howToFix:
        'Use uppercase names with underscores and remove or fill blank entries. Reference ' +
        'sensitive values through an environment variable such as `${SYSTEM_ENV_VAR}`.',
      relatedRules: ['settings-file-path-not-found', 'settings-permission-empty-pattern'],
    },
  },

  validate: (context) => {
    const { filePath, fileContent } = context;

    const config = readSettings(filePath, fileContent);
    if (!config || !isObject(config.env)) return;

    // Validate each environment variable
    for (const [key, value] of Object.entries(config.env)) {
      if (typeof value !== 'string') continue; // Schema reports malformed values.
      // Validate key format (should be uppercase with underscores)
      if (!ENV_VAR_NAME_PATTERN.test(key)) {
        context.report({
          message: `Non-standard env var name: ${key}`,
        });
      }

      // Check for empty values
      if (!value || value.trim().length === 0) {
        context.report({
          message: `Empty value for environment variable: ${key}`,
        });
      }

      // Check for potential secrets in plain text
      if (
        key.toLowerCase().includes('secret') ||
        key.toLowerCase().includes('key') ||
        key.toLowerCase().includes('token') ||
        key.toLowerCase().includes('password')
      ) {
        if (!value.startsWith('${') && value.length > 10) {
          context.report({
            message: `Possible hardcoded secret: ${key}`,
          });
        }
      }
    }
  },
};
