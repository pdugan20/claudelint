/**
 * Rule: skill-agent
 *
 * When skill context is "fork", agent field is required to specify which agent to use
 *
 * Uses thin wrapper pattern: delegates to SkillFrontmatterWithRefinements for cross-field validation
 */

import { Rule, RuleContext } from '../../types/rule';
import { SkillFrontmatterWithRefinements } from '../../schemas/skill-frontmatter.schema';
import { extractFrontmatter, getFrontmatterFieldLine } from '../../utils/formats/markdown';

export const rule: Rule = {
  meta: {
    id: 'skill-agent',
    name: 'Skill Agent Requirement',
    description: 'The optional agent field in SKILL.md must be a string',
    category: 'Skills',
    severity: 'error',
    fixable: false,
    deprecated: false,
    since: '0.2.0',
    docUrl: 'https://claudelint.com/rules/skills/skill-agent',
    docs: {
      recommended: true,
      summary: 'Requires the agent field when a skill uses fork context mode.',
      rationale:
        'A fork-mode skill without an agent field has no subagent to delegate to, causing a runtime failure.',
      details:
        'A skill can set `context: fork` to run in a separate subagent. The optional `agent` ' +
        'field selects which subagent to use. When supplied, it must be a string. A YAML list ' +
        'is invalid even if it contains only one name.',
      examples: {
        incorrect: [
          {
            description: 'A list of agents',
            code: '---\nname: deploy\ndescription: Deploys the application\ncontext: fork\nagent: [reviewer]\n---',
            language: 'yaml',
          },
        ],
        correct: [
          {
            description: 'Fork context with agent specified',
            code: '---\nname: deploy\ndescription: Deploys the app to production\ncontext: fork\nagent: deploy-agent\n---',
          },
          {
            description: 'Forked skill using the default agent',
            code: '---\nname: deploy\ndescription: Deploys the app to production\ncontext: fork\n---',
          },
        ],
      },
      howToFix: 'Set `agent` to one subagent name or omit it to use the default.',
      relatedRules: ['skill-context'],
    },
  },
  validate: (context: RuleContext) => {
    const { frontmatter } = extractFrontmatter(context.fileContent);

    if (!frontmatter) {
      return;
    }

    // Use SkillFrontmatterWithRefinements for cross-field validation
    const result = SkillFrontmatterWithRefinements.safeParse(frontmatter);

    if (!result.success) {
      // Find agent-related errors
      const agentError = result.error.issues.find((issue) => issue.path.includes('agent'));

      if (agentError) {
        const line = getFrontmatterFieldLine(context.fileContent, 'agent');
        context.report({
          message: agentError.message,
          line,
        });
      }
    }
  },
};
