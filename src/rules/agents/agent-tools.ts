/**
 * Rule: agent-tools
 *
 * Agent tools must be an array of tool names, cannot be used with disallowed-tools
 *
 * Uses thin wrapper pattern: delegates to AgentFrontmatterWithRefinements for cross-field validation
 */

import { Rule, RuleContext } from '../../types/rule';
import {
  AgentFrontmatterSchema,
  AgentFrontmatterWithRefinements,
} from '../../schemas/agent-frontmatter.schema';
import { extractFrontmatter, getFrontmatterFieldLine } from '../../utils/formats/markdown';

export const rule: Rule = {
  meta: {
    id: 'agent-tools',
    name: 'Agent Tools Format',
    description: 'The tools field accepts a string or a list of tool names',
    category: 'Agents',
    severity: 'error',
    fixable: false,
    deprecated: false,
    since: '0.2.0',
    docUrl: 'https://claudelint.com/rules/agents/agent-tools',
    docs: {
      recommended: true,
      summary:
        'Validates that agent tools is a properly formatted array ' +
        'and is not used alongside disallowedTools.',
      rationale:
        'Using both tools and disallowedTools creates contradictory restrictions; a malformed array causes runtime errors.',
      details:
        'An agent’s `tools` field accepts a string of tool names or a YAML list of strings. ' +
        'You can also set `disallowedTools`. Claude Code removes excluded tools first, so a ' +
        'tool listed in both fields remains unavailable.',
      examples: {
        incorrect: [
          {
            description: 'A number in a tool list',
            code: '---\nname: code-agent\ndescription: Writes and edits code\ntools: [Bash, 42]\n---',
            language: 'yaml',
          },
        ],
        correct: [
          {
            description: 'One allowed tool',
            code: '---\nname: code-agent\ndescription: Writes and edits code\ntools: Bash\n---',
          },
          {
            description: 'An allowlist with an explicit exclusion',
            code: '---\nname: code-agent\ndescription: Writes and edits code\ntools:\n  - Bash\n  - Edit\ndisallowedTools:\n  - Write\n---',
          },
        ],
      },
      howToFix:
        'Use a tool name, a comma-separated string or a YAML list of names. Remove any ' +
        'non-string entries.',
      relatedRules: ['agent-disallowed-tools'],
    },
  },
  validate: (context: RuleContext) => {
    const { frontmatter } = extractFrontmatter(context.fileContent);

    if (!frontmatter || !frontmatter.tools) {
      return;
    }

    // First validate the array itself
    const toolsSchema = AgentFrontmatterSchema.shape.tools;
    const result = toolsSchema.safeParse(frontmatter.tools);

    if (!result.success) {
      const line = getFrontmatterFieldLine(context.fileContent, 'tools');
      context.report({
        message: result.error.issues[0].message,
        line,
      });
      return;
    }

    // Then check cross-field validation (mutual exclusivity with disallowed-tools)
    const crossFieldResult = AgentFrontmatterWithRefinements.safeParse(frontmatter);

    if (!crossFieldResult.success) {
      const toolsError = crossFieldResult.error.issues.find((issue) =>
        issue.path.includes('tools')
      );

      if (toolsError) {
        const line = getFrontmatterFieldLine(context.fileContent, 'tools');
        context.report({
          message: toolsError.message,
          line,
        });
      }
    }
  },
};
