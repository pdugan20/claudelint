/**
 * Rule: agent-skills
 *
 * Agent skills must be an array of skill names
 *
 * Uses thin wrapper pattern: delegates to AgentFrontmatterSchema.shape.skills for validation
 */

import { Rule, RuleContext } from '../../types/rule';
import { AgentFrontmatterSchema } from '../../schemas/agent-frontmatter.schema';
import { extractFrontmatter, getFrontmatterFieldLine } from '../../utils/formats/markdown';

export const rule: Rule = {
  meta: {
    id: 'agent-skills',
    name: 'Agent Skills Format',
    description: 'Agent skills must be an array of skill names',
    category: 'Agents',
    severity: 'error',
    fixable: false,
    deprecated: false,
    since: '0.2.0',
    docUrl: 'https://claudelint.com/rules/agents/agent-skills',
    docs: {
      recommended: true,
      summary:
        'Validates that agent skills is a properly formatted array ' + 'of skill name strings.',
      rationale:
        'A malformed skills array prevents the agent framework from correctly resolving and loading skill definitions.',
      details:
        'The `skills` field in agent frontmatter takes a YAML list of skill names. Each item ' +
        'must be a string, even if the list contains only one name. The separate ' +
        '`agent-skills-not-found` rule checks whether the referenced skills exist.',
      examples: {
        incorrect: [
          {
            description: 'Skills as a single string instead of array',
            code:
              '---\nname: deploy-agent\n' +
              'description: Handles deployment pipelines\n' +
              'skills: run-tests\n---',
          },
          {
            description: 'Skills with non-string entries',
            code:
              '---\nname: deploy-agent\n' +
              'description: Handles deployment pipelines\n' +
              'skills:\n  - 42\n  - true\n---',
          },
        ],
        correct: [
          {
            description: 'Skills as a valid array of skill names',
            code:
              '---\nname: deploy-agent\n' +
              'description: Handles deployment pipelines\n' +
              'skills:\n  - run-tests\n  - deploy\n---',
          },
        ],
      },
      howToFix:
        'List each skill name under `skills` with a leading dash. Quote names that YAML could ' +
        'interpret as numbers or booleans.',
      relatedRules: ['agent-skills-not-found'],
    },
  },
  validate: (context: RuleContext) => {
    const { frontmatter } = extractFrontmatter(context.fileContent);

    if (!frontmatter || !frontmatter.skills) {
      return;
    }

    const skillsSchema = AgentFrontmatterSchema.shape.skills;
    const result = skillsSchema.safeParse(frontmatter.skills);

    if (!result.success) {
      const line = getFrontmatterFieldLine(context.fileContent, 'skills');
      context.report({
        message: result.error.issues[0].message,
        line,
      });
    }
  },
};
