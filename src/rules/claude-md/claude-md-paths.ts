/**
 * Rule: claude-md-paths
 *
 * Claude MD paths must be a non-empty array with at least one path pattern.
 * This rule only validates .claude/rules/*.md files which require frontmatter.
 */

import { Rule } from '../../types/rule';
import { extractFrontmatter } from '../../utils/formats/markdown';

export const rule: Rule = {
  meta: {
    id: 'claude-md-paths',
    name: 'Claude MD Paths Format',
    description: 'Rule file paths must be a non-empty list of non-empty strings',
    category: 'CLAUDE.md',
    severity: 'error',
    fixable: false,
    deprecated: false,
    since: '0.2.0',
    docUrl: 'https://claudelint.com/rules/claude-md/claude-md-paths',
    docs: {
      recommended: true,
      summary:
        'Validates that the `paths` field in rule file frontmatter is a non-empty array of strings.',
      rationale:
        'An invalid paths field prevents the rule from matching any files, silently disabling the scoped rule.',
      details:
        'The optional `paths` field in `.claude/rules/` frontmatter determines which files a ' +
        'rule applies to. When specified, it must contain a non-empty array of non-empty ' +
        'strings, typically glob patterns.\n\n' +
        'Files without `paths` pass this check.',
      examples: {
        incorrect: [
          {
            description: 'Paths as a string instead of an array',
            code: '---\n' + 'paths: src/**/*.ts\n' + '---\n\n' + 'TypeScript coding standards.',
            language: 'markdown',
          },
          {
            description: 'Empty paths array',
            code: '---\n' + 'paths: []\n' + '---\n\n' + 'These guidelines apply to nothing.',
            language: 'markdown',
          },
          {
            description: 'Paths array with an empty string',
            code: '---\n' + 'paths:\n' + '  - ""\n' + '---\n\n' + 'Guidelines with invalid path.',
            language: 'markdown',
          },
        ],
        correct: [
          {
            description: 'Paths as a properly formatted array',
            code:
              '---\n' +
              'paths:\n' +
              '  - src/**/*.ts\n' +
              '  - src/**/*.tsx\n' +
              '---\n\n' +
              'TypeScript coding standards.',
            language: 'markdown',
          },
        ],
      },
      howToFix:
        'List each pattern as a YAML array item under `paths`. Remove blank entries or omit ' +
        '`paths` if the rule applies everywhere.',
      relatedRules: ['claude-md-glob-pattern-backslash', 'claude-md-glob-pattern-too-broad'],
    },
  },

  validate: (context) => {
    const { filePath, fileContent } = context;

    // Only validate .claude/rules/*.md files
    if (!filePath.includes('.claude/rules/')) {
      return;
    }

    // Parse frontmatter
    const { frontmatter } = extractFrontmatter<{ paths?: unknown }>(fileContent);
    if (!frontmatter) {
      return; // No frontmatter or parse errors handled elsewhere
    }

    // Check if paths field exists
    if (!frontmatter.paths) {
      return; // Missing paths is optional in some cases
    }

    // Validate paths is a non-empty array
    if (!Array.isArray(frontmatter.paths)) {
      context.report({
        message: 'Paths field must be an array',
      });
      return;
    }

    if (frontmatter.paths.length === 0) {
      context.report({
        message: 'Paths array must contain at least one path pattern',
      });
      return;
    }

    // Validate each path is a non-empty string
    for (const [index, path] of frontmatter.paths.entries()) {
      if (typeof path !== 'string') {
        context.report({
          message: `Path at index ${index} must be a string`,
        });
      } else if (path.trim().length === 0) {
        context.report({
          message: `Path at index ${index} cannot be empty`,
        });
      }
    }
  },
};
