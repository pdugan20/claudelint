/**
 * Rule: agent-disallowed-tools
 *
 * Agent disallowedTools must be an array of tool names
 *
 * Uses thin wrapper pattern: delegates to AgentFrontmatterSchema.shape for validation
 */

import { Rule, RuleContext } from '../../types/rule';
import { AgentFrontmatterSchema } from '../../schemas/agent-frontmatter.schema';
import { extractFrontmatter, getFrontmatterFieldLine } from '../../utils/formats/markdown';

export const rule: Rule = {
  meta: {
    id: 'agent-disallowed-tools',
    name: 'Agent Disallowed Tools Format',
    description: 'The disallowedTools field accepts a string or a list of tool names',
    category: 'Agents',
    severity: 'error',
    fixable: false,
    deprecated: false,
    since: '0.2.0',
    docUrl: 'https://claudelint.com/rules/agents/agent-disallowed-tools',
    docs: {
      recommended: true,
      summary:
        'Validates that agent disallowedTools is a properly formatted ' +
        'array of tool name strings.',
      rationale:
        'A malformed disallowedTools field causes runtime errors when the agent framework parses tool restrictions.',
      details:
        'Use `disallowedTools` in agent frontmatter to exclude tools. A single string, a ' +
        'comma-separated string and a YAML list of strings are valid. If `tools` is also ' +
        'present, exclusions apply first. A number or boolean in the list triggers a format ' +
        'error.',
      examples: {
        incorrect: [
          {
            description: 'disallowedTools with non-string entries',
            code: '---\nname: safe-agent\ndescription: Agent with tool restrictions\ndisallowedTools:\n  - 123\n  - true\n---',
          },
        ],
        correct: [
          {
            description: 'One excluded tool',
            code: '---\nname: safe-agent\ndescription: Agent with tool restrictions\ndisallowedTools: Bash\n---',
          },
          {
            description: 'disallowedTools as a valid array of tool names',
            code: '---\nname: safe-agent\ndescription: Agent with tool restrictions\ndisallowedTools:\n  - Bash\n  - Write\n---',
          },
        ],
      },
      howToFix:
        'Write the excluded tool names as a string or list of strings. Remove entries that are ' +
        'numbers or booleans.',
      relatedRules: ['agent-tools'],
    },
  },
  validate: (context: RuleContext) => {
    const { frontmatter } = extractFrontmatter(context.fileContent);

    if (!frontmatter || !frontmatter.disallowedTools) {
      return;
    }

    const disallowedToolsSchema = AgentFrontmatterSchema.shape.disallowedTools;
    const result = disallowedToolsSchema.safeParse(frontmatter.disallowedTools);

    if (!result.success) {
      const line = getFrontmatterFieldLine(context.fileContent, 'disallowedTools');
      context.report({
        message: result.error.issues[0].message,
        line,
      });
    }
  },
};
