/**
 * Rule: skill-name
 *
 * Skill name must be lowercase-with-hyphens, under 64 characters, with no XML tags or reserved words
 *
 * Uses thin wrapper pattern: delegates to SkillFrontmatterSchema.shape.name for validation
 */

import { Rule, RuleContext } from '../../types/rule';
import { SkillFrontmatterSchema } from '../../schemas/skill-frontmatter.schema';
import { extractFrontmatter, getFrontmatterFieldLine } from '../../utils/formats/markdown';

export const rule: Rule = {
  meta: {
    id: 'skill-name',
    name: 'Skill Name Format',
    description: 'Skill names allow up to 64 lowercase letters, digits and hyphens',
    category: 'Skills',
    severity: 'error',
    fixable: false,
    deprecated: false,
    since: '0.2.0',
    docUrl: 'https://claudelint.com/rules/skills/skill-name',
    docs: {
      recommended: true,
      summary:
        'Enforces that skill names use lowercase-with-hyphens format and are under 64 characters.',
      rationale:
        'Non-standard names break URL generation, directory lookups, and cross-referencing between skills.',
      details:
        'The `name` field in `SKILL.md` accepts lowercase letters, digits and hyphens, up to ' +
        '64 characters. Spaces, underscores and XML tags are invalid. The reserved words ' +
        '`claude` and `anthropic` are also rejected when they appear inside a longer name.',
      examples: {
        incorrect: [
          {
            description: 'Name with uppercase letters and a space',
            code: '---\nname: My-Skill\n---',
            language: 'yaml',
          },
          {
            description: 'Name exceeding 64 characters',
            code: '---\nname: this-is-an-extremely-long-skill-name-that-exceeds-the-sixty-four-character-limit\n---',
            language: 'yaml',
          },
        ],
        correct: [
          {
            description: 'Valid lowercase hyphenated name',
            code: '---\nname: deploy-to-staging\n---',
            language: 'yaml',
          },
          { description: 'Name with a digit', code: '---\nname: lint-v2\n---', language: 'yaml' },
        ],
      },
      howToFix:
        'Replace spaces with hyphens, lowercase the name and remove reserved words. Keep the ' +
        'result within 64 characters.',
      relatedRules: ['skill-name-directory-mismatch', 'skill-description'],
    },
  },
  validate: (context: RuleContext) => {
    // Extract frontmatter
    const { frontmatter } = extractFrontmatter(context.fileContent);

    if (!frontmatter || !frontmatter.name) {
      return; // Field not present - let other rules handle missing fields
    }

    // Delegate to Zod schema validator for 'name' field
    const nameSchema = SkillFrontmatterSchema.shape.name;
    const result = nameSchema.safeParse(frontmatter.name);

    if (!result.success) {
      // Report first error with proper context
      const line = getFrontmatterFieldLine(context.fileContent, 'name');
      context.report({
        message: result.error.issues[0].message,
        line,
      });
    }
  },
};
