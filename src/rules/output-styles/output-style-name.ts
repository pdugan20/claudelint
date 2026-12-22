/**
 * Rule: output-style-name
 *
 * Output style name must be lowercase-with-hyphens, under 64 characters, with no XML tags
 *
 * This validation is implemented in OutputStyleFrontmatterSchema which validates
 * the field using lowercaseHyphens(), max(64), noXMLTags().
 */

import { Rule } from '../../types/rule';

export const rule: Rule = {
  meta: {
    id: 'output-style-name',
    name: 'Output Style Name Format',
    description: 'Output style name must be a string when specified',
    category: 'OutputStyles',
    severity: 'error',
    fixable: false,
    deprecated: false,
    since: '0.2.0',
    docUrl: 'https://claudelint.com/rules/output-styles/output-style-name',
    docs: {
      recommended: true,
      summary: 'Enforces lowercase-with-hyphens format for output style names.',
      rationale:
        'Inconsistent naming breaks style references; lowercase-hyphen names match file-system conventions.',
      details:
        'An output style can supply a display name in the `name` field. The field is optional ' +
        'and accepts a string, including spaces and uppercase letters. Lists and mappings are ' +
        'invalid. The separate directory-matching rule covers legacy layouts.',
      examples: {
        incorrect: [
          {
            description: 'A list in the `name` field',
            code: '---\nname: [concise, prose]\n---',
            language: 'markdown',
          },
        ],
        correct: [
          {
            description: 'A valid string',
            code: '---\nname: Concise Prose\n---',
            language: 'markdown',
          },
        ],
      },
      howToFix: 'Write `name` as a single string or omit the field.',
      relatedRules: ['output-style-description', 'output-style-examples'],
    },
  },
  validate: () => {
    // No-op: Validation implemented in OutputStyleFrontmatterSchema
    // Schema validates using lowercaseHyphens(), max(64), noXMLTags()
  },
};
