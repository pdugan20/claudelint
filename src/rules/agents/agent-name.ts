/**
 * Rule: agent-name
 *
 * Agent name must be lowercase-with-hyphens, under 64 characters, with no XML tags
 *
 * Uses thin wrapper pattern: delegates to AgentFrontmatterSchema.shape.name for validation
 */

import { Rule, RuleContext } from '../../types/rule';
import { AgentFrontmatterSchema } from '../../schemas/agent-frontmatter.schema';
import { extractFrontmatter, getFrontmatterFieldLine } from '../../utils/formats/markdown';

export const rule: Rule = {
  meta: {
    id: 'agent-name',
    name: 'Agent Name Format',
    description: 'Agent names allow up to 64 lowercase letters, digits and hyphens',
    category: 'Agents',
    severity: 'error',
    fixable: false,
    deprecated: false,
    since: '0.2.0',
    docUrl: 'https://claudelint.com/rules/agents/agent-name',
    docs: {
      recommended: true,
      summary: 'Validates that agent names follow the lowercase-with-hyphens naming convention.',
      rationale:
        'Inconsistent naming breaks agent discovery and conflicts with reserved syntax in the agent framework.',
      details:
        'The `name` in agent frontmatter accepts lowercase letters, digits and hyphens, up to ' +
        '64 characters. Uppercase letters, spaces, underscores and XML tags trigger an error. ' +
        'The separate `agent-name-filename-mismatch` rule checks whether the name matches the ' +
        'filename.',
      examples: {
        incorrect: [
          {
            description: 'Agent name with uppercase letters',
            code: '---\nname: My-Agent\ndescription: Handles code reviews\n---',
            language: 'yaml',
          },
          {
            description: 'Agent name containing XML tags',
            code: '---\nname: <agent>helper</agent>\ndescription: Handles code reviews\n---',
            language: 'yaml',
          },
        ],
        correct: [
          {
            description: 'Agent name using lowercase and hyphens',
            code: '---\nname: code-review-agent\ndescription: Handles code reviews for pull requests\n---',
            language: 'yaml',
          },
        ],
      },
      howToFix:
        'Use lowercase letters, digits and hyphens. Shorten the name to 64 characters or fewer.',
      relatedRules: ['agent-description'],
    },
  },
  validate: (context: RuleContext) => {
    const { frontmatter } = extractFrontmatter(context.fileContent);

    if (!frontmatter || !frontmatter.name) {
      return;
    }

    const nameSchema = AgentFrontmatterSchema.shape.name;
    const result = nameSchema.safeParse(frontmatter.name);

    if (!result.success) {
      const line = getFrontmatterFieldLine(context.fileContent, 'name');
      context.report({
        message: result.error.issues[0].message,
        line,
      });
    }
  },
};
