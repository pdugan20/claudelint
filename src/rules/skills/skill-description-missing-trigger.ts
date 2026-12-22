/**
 * Rule: skill-description-missing-trigger
 *
 * Warns when skill description lacks trigger phrases.
 * Per Anthropic guide, descriptions should include "Use when" / "Use for" /
 * quoted trigger phrases so the model knows when to load the skill.
 */

import { Rule, RuleContext } from '../../types/rule';
import { extractFrontmatter, getFrontmatterFieldLine } from '../../utils/formats/markdown';

export const rule: Rule = {
  meta: {
    id: 'skill-description-missing-trigger',
    name: 'Skill Description Missing Trigger',
    description: 'Skill descriptions should explain when to use the skill',
    category: 'Skills',
    severity: 'warn',
    fixable: false,
    deprecated: false,
    since: '0.2.0',
    docUrl: 'https://claudelint.com/rules/skills/skill-description-missing-trigger',
    docs: {
      strict: true,
      summary:
        'Warns when a skill description lacks trigger phrases that help the model know when to load the skill.',
      rationale:
        'Without trigger phrases, Claude Code cannot match user requests to the skill, making it undiscoverable.',
      details:
        'A trigger phrase tells the model when to use a skill. claudelint looks for phrases ' +
        'such as “Use when”, “Use for” or “Use this” in the `description` field. A quoted ' +
        'phrase can also identify a request that should activate the skill.',
      examples: {
        incorrect: [
          {
            description: 'Description without any trigger phrases',
            code: '---\nname: deploy\ndescription: Deploys the application to production environments\n---',
          },
        ],
        correct: [
          {
            description: 'Description with "Use when" trigger phrase',
            code: '---\nname: deploy\ndescription: Deploys the application. Use when the user asks to ship or release code.\n---',
          },
          {
            description: 'Description with quoted trigger phrases',
            code: '---\nname: deploy\ndescription: Deploys the application. Responds to "deploy", "ship", or "release" commands.\n---',
          },
        ],
      },
      howToFix:
        'Add a short sentence describing the request that should activate the skill, or quote ' +
        'the words users are likely to type.',
      relatedRules: ['skill-description', 'skill-description-quality'],
    },
  },
  validate: (context: RuleContext) => {
    const { frontmatter } = extractFrontmatter(context.fileContent);

    if (
      !frontmatter ||
      !frontmatter['description'] ||
      typeof frontmatter['description'] !== 'string'
    ) {
      return; // No description to check (handled by skill-description rule)
    }

    const description = frontmatter['description'];

    // Check for trigger phrase patterns
    const hasUseWhen = /use\s+when\b/i.test(description);
    const hasUseFor = /use\s+(this\s+)?(skill\s+)?for\b/i.test(description);
    const hasQuotedPhrases = /["'].*["']/.test(description);
    const hasUseToOrThis = /use\s+(this|to)\b/i.test(description);

    if (!hasUseWhen && !hasUseFor && !hasQuotedPhrases && !hasUseToOrThis) {
      const line = getFrontmatterFieldLine(context.fileContent, 'description');
      context.report({
        message: 'Description missing trigger phrases',
        line,
        fix: 'Add trigger phrases like "Use when the user asks to..." or "Use for validating..."',
      });
    }
  },
};
