/**
 * Rule: output-style-description
 *
 * Output style description must be at least 10 characters, written in third person, with no XML tags
 *
 * This validation is implemented in OutputStyleFrontmatterSchema which validates
 * the field using min(10), noXMLTags(), thirdPerson().
 */

import { Rule } from '../../types/rule';

export const rule: Rule = {
  meta: {
    id: 'output-style-description',
    name: 'Output Style Description Format',
    description: 'Output style description must be a string when specified',
    category: 'OutputStyles',
    severity: 'error',
    fixable: false,
    deprecated: false,
    since: '0.2.0',
    docUrl: 'https://claudelint.com/rules/output-styles/output-style-description',
    docs: {
      recommended: true,
      summary: 'Enforces format requirements for output style descriptions.',
      rationale:
        'Short or first-person descriptions confuse model interpretation; third-person phrasing and minimum length ensure clarity.',
      details:
        'The optional `description` field in output style frontmatter accepts a string. A ' +
        'short phrase or a first-person sentence is valid. A YAML list or mapping triggers a ' +
        'type error.',
      examples: {
        incorrect: [
          {
            description: 'A list in the `description` field',
            code: '---\ndescription: [brief, direct]\n---',
            language: 'markdown',
          },
        ],
        correct: [
          {
            description: 'A valid string',
            code: '---\ndescription: Brief\n---',
            language: 'markdown',
          },
        ],
      },
      howToFix: 'Write `description` as a single string or omit the field.',
      relatedRules: ['output-style-name', 'output-style-examples'],
    },
  },
  validate: () => {
    // No-op: Validation implemented in OutputStyleFrontmatterSchema
    // Schema validates using min(10), noXMLTags(), thirdPerson()
  },
};
