/**
 * Rule: skill-tags
 *
 * Skill tags must be an array of strings
 *
 * Uses thin wrapper pattern: delegates to SkillFrontmatterSchema.shape.tags for validation
 */

import { Rule, RuleContext } from '../../types/rule';
import { SkillFrontmatterSchema } from '../../schemas/skill-frontmatter.schema';
import { extractFrontmatter, getFrontmatterFieldLine } from '../../utils/formats/markdown';

export const rule: Rule = {
  meta: {
    id: 'skill-tags',
    name: 'Skill Tags Format',
    description: 'Skill tags must be an array of strings',
    category: 'Skills',
    severity: 'error',
    fixable: false,
    deprecated: false,
    since: '0.2.0',
    docUrl: 'https://claudelint.com/rules/skills/skill-tags',
    docs: {
      recommended: true,
      summary:
        'Enforces that the `tags` field in SKILL.md frontmatter is a valid array of strings.',
      rationale:
        'A malformed tags field prevents proper categorization and search in skill listings.',
      details:
        'The optional `tags` field in `SKILL.md` groups related skills. It accepts a YAML list ' +
        'of strings. A comma-separated string is a single value, and unquoted tags like `true` ' +
        'or `123` become booleans or numbers in YAML.',
      examples: {
        incorrect: [
          {
            description: 'Tags as a single string instead of an array',
            code: '---\nname: deploy-app\ntags: deployment\n---',
          },
          {
            description: 'Tags array containing non-string values',
            code: '---\nname: deploy-app\ntags:\n  - deployment\n  - 123\n---',
          },
        ],
        correct: [
          {
            description: 'Valid tags array',
            code: '---\nname: deploy-app\ntags:\n  - deployment\n  - ci-cd\n  - production\n---',
          },
          {
            description: 'No tags field (tags are optional)',
            code: '---\nname: deploy-app\ndescription: Deploys the application\n---',
          },
        ],
      },
      howToFix:
        'Use a list such as `tags: [deployment, testing]`. Quote any tag that YAML would read ' +
        'as a number or boolean.',
      relatedRules: ['skill-name', 'skill-description'],
    },
  },
  validate: (context: RuleContext) => {
    const { frontmatter } = extractFrontmatter(context.fileContent);

    if (!frontmatter || !frontmatter.tags) {
      return;
    }

    const tagsSchema = SkillFrontmatterSchema.shape.tags;
    const result = tagsSchema.safeParse(frontmatter.tags);

    if (!result.success) {
      const line = getFrontmatterFieldLine(context.fileContent, 'tags');
      context.report({
        message: result.error.issues[0].message,
        line,
      });
    }
  },
};
