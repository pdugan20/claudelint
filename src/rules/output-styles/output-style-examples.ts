import { Rule } from '../../types/rule';

export const rule: Rule = {
  meta: {
    id: 'output-style-examples',
    name: 'Output Style Examples Format',
    description: 'Deprecated. Output style frontmatter has no examples field.',
    category: 'OutputStyles',
    severity: 'off',
    fixable: false,
    deprecated: {
      reason: 'Output style frontmatter has no examples field.',

      removeInVersion: '2.0.0',
    },
    since: '0.2.0',
    docUrl: 'https://claudelint.com/rules/output-styles/output-style-examples',
    docs: {
      recommended: false,
      summary: 'Output style frontmatter has no examples field.',
      rationale: 'This ID is retained for compatibility with existing configurations until v2.',
      details:
        'The output style schema has no `examples` field. This rule never validated examples. You can include examples in the Markdown body of an output style. The ID remains available until v2.',
      examples: { incorrect: [], correct: [] },
      howToFix:
        'Remove `output-style-examples` from your configuration. No replacement is required.',
      relatedRules: ['output-style-name', 'output-style-description'],
    },
  },
  validate: () => {
    // Retain the ID for configuration validation and migration.
  },
};
