/**
 * Rule: skill-overly-generic-name
 *
 * Flags skill names that are too generic to describe functionality.
 * Based on Anthropic Skills Guide p11: "Avoid generic names"
 */

import { Rule, RuleContext } from '../../types/rule';
import { extractFrontmatter, getFrontmatterFieldLine } from '../../utils/formats/markdown';

/** Generic keywords that should not be used alone as a skill name. */
const GENERIC_KEYWORDS = [
  'helper',
  'util',
  'utils',
  'tool',
  'tools',
  'script',
  'scripts',
  'manager',
  'handler',
  'processor',
  'service',
  'common',
  'shared',
  'main',
  'core',
  'base',
];

/** Single-word verbs that need additional specificity in a skill name. */
const GENERIC_VERBS = [
  'format',
  'validate',
  'test',
  'build',
  'deploy',
  'run',
  'execute',
  'process',
  'handle',
  'manage',
  'create',
  'update',
  'delete',
  'check',
  'analyze',
  'generate',
  'convert',
  'transform',
];

export const rule: Rule = {
  meta: {
    id: 'skill-overly-generic-name',
    name: 'Skill Overly Generic Name',
    description: 'Skill names should identify a specific task or target',
    category: 'Skills',
    severity: 'warn',
    fixable: false,
    deprecated: false,
    since: '0.2.0',
    docUrl: 'https://claudelint.com/rules/skills/skill-overly-generic-name',
    docs: {
      recommended: true,
      summary: 'Flags skill names that are too generic to convey what the skill does.',
      rationale:
        'Generic names like "helper" or "utils" provide no clue about functionality, confusing users and the AI.',
      details:
        'A name such as `deploy` gives little indication of what the skill deploys. claudelint ' +
        'flags single verbs from its generic verb list and names made entirely of generic ' +
        'terms, such as `helper-utils`. Adding a target or task makes the name easier to ' +
        'recognize.',
      examples: {
        incorrect: [
          {
            description: 'Single-word generic verb',
            code: '---\nname: deploy\ndescription: Deploys the application\n---',
          },
          {
            description: 'Name composed only of generic keywords',
            code: '---\nname: helper-utils\ndescription: Helper utilities\n---',
          },
        ],
        correct: [
          {
            description: 'Descriptive name indicating what is deployed',
            code: '---\nname: deploy-staging\ndescription: Deploys the application to staging\n---',
          },
          {
            description: 'Specific name with context',
            code: '---\nname: format-sql\ndescription: Formats SQL query files\n---',
          },
        ],
      },
      howToFix:
        'Name the target or task. For example, rename `deploy` to `deploy-staging` or `utils` ' +
        'to `string-utils`.',
      relatedRules: ['skill-name', 'skill-name-directory-mismatch', 'skill-description-quality'],
      furtherReading: [
        {
          title: 'Skill authoring best practices (Anthropic)',
          url: 'https://platform.claude.com/docs/en/agents-and-tools/agent-skills/best-practices',
        },
      ],
    },
  },
  validate: (context: RuleContext) => {
    // Extract frontmatter
    const { frontmatter } = extractFrontmatter(context.fileContent);

    if (!frontmatter || !frontmatter.name) {
      return; // Field not present - let other rules handle missing fields
    }

    const name = frontmatter.name as string;
    const nameParts = name.split('-');

    // Check if name is only a single generic verb
    if (nameParts.length === 1 && GENERIC_VERBS.includes(nameParts[0].toLowerCase())) {
      const line = getFrontmatterFieldLine(context.fileContent, 'name');
      context.report({
        message: `Name "${name}" is too generic`,
        line,
      });
      return;
    }

    // Check if name is ONLY generic keywords (no descriptive parts)
    const isOnlyGeneric = nameParts.every((part) => GENERIC_KEYWORDS.includes(part.toLowerCase()));

    if (isOnlyGeneric) {
      const line = getFrontmatterFieldLine(context.fileContent, 'name');
      context.report({
        message: `Name "${name}" is too generic`,
        line,
      });
    }
  },
};
