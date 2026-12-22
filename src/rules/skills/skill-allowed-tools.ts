/**
 * Rule: skill-allowed-tools
 *
 * Skill allowed-tools must be an array of tool names
 *
 * Uses thin wrapper pattern: delegates to SkillFrontmatterSchema.shape for validation
 */

import { Rule, RuleContext } from '../../types/rule';
import { SkillFrontmatterSchema } from '../../schemas/skill-frontmatter.schema';
import { extractFrontmatter, getFrontmatterFieldLine } from '../../utils/formats/markdown';

export const rule: Rule = {
  meta: {
    id: 'skill-allowed-tools',
    name: 'Skill Allowed Tools Format',
    description: 'The allowed-tools field accepts a string or a list of strings',
    category: 'Skills',
    severity: 'error',
    fixable: false,
    deprecated: false,
    since: '0.2.0',
    docUrl: 'https://claudelint.com/rules/skills/skill-allowed-tools',
    docs: {
      recommended: true,
      summary: 'Validates that allowed-tools is a proper array of tool name strings.',
      rationale:
        'A malformed allowed-tools field is silently ignored, leaving all tools accessible.',
      details:
        'The optional `allowed-tools` field in `SKILL.md` accepts a string or a YAML list of ' +
        'strings. A single tool such as `Bash` is valid. A mapping or a list containing ' +
        'numbers or booleans fails the format check.',
      examples: {
        incorrect: [
          {
            description: 'Mapping where a tool name or list is expected',
            code: '---\nname: deploy\ndescription: Deploys the app\nallowed-tools: {Bash: true}\n---',
            language: 'yaml',
          },
        ],
        correct: [
          {
            description: 'One tool as a string',
            code: '---\nname: deploy\ndescription: Deploys the app\nallowed-tools: Bash\n---',
          },
          {
            description: 'Valid allowed-tools array',
            code: '---\nname: deploy\ndescription: Deploys the app\nallowed-tools:\n  - Bash\n  - Read\n  - Write\n---',
          },
        ],
      },
      howToFix: 'Write a single tool name as a string or list the tools as separate YAML strings.',
      relatedRules: ['skill-allowed-tools-not-used', 'skill-mcp-tool-qualified-name'],
    },
  },
  validate: (context: RuleContext) => {
    const { frontmatter } = extractFrontmatter(context.fileContent);

    if (!frontmatter || !frontmatter['allowed-tools']) {
      return;
    }

    const allowedToolsSchema = SkillFrontmatterSchema.shape['allowed-tools'];
    const result = allowedToolsSchema.safeParse(frontmatter['allowed-tools']);

    if (!result.success) {
      const line = getFrontmatterFieldLine(context.fileContent, 'allowed-tools');
      context.report({
        message: result.error.issues[0].message,
        line,
      });
    }
  },
};
