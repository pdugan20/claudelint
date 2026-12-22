/**
 * Rule: skill-version
 *
 * Skill version must follow semantic versioning format (e.g., 1.0.0)
 *
 * Uses thin wrapper pattern: delegates to SkillFrontmatterSchema.shape.version for validation
 */

import { Rule, RuleContext } from '../../types/rule';
import { SkillFrontmatterSchema } from '../../schemas/skill-frontmatter.schema';
import { extractFrontmatter, getFrontmatterFieldLine } from '../../utils/formats/markdown';

export const rule: Rule = {
  meta: {
    id: 'skill-version',
    name: 'Skill Version Format',
    description: 'Skill versions must follow semantic versioning',
    category: 'Skills',
    severity: 'error',
    fixable: false,
    deprecated: false,
    since: '0.2.0',
    docUrl: 'https://claudelint.com/rules/skills/skill-version',
    docs: {
      recommended: true,
      summary:
        'Enforces that the `version` field in SKILL.md frontmatter follows semantic versioning.',
      rationale:
        'Non-semver versions break automated version comparison and dependency resolution.',
      details:
        'The optional `version` field in `SKILL.md` uses semantic versioning. A complete ' +
        'version includes major, minor and patch numbers. A prerelease suffix such as ' +
        '`-beta.1` is valid. A leading `v` or a missing patch number triggers an error.',
      examples: {
        incorrect: [
          {
            description: 'Version missing the patch number',
            code: '---\nname: deploy-app\nversion: "1.0"\n---',
            language: 'yaml',
          },
          {
            description: 'Version with a leading v',
            code: '---\nname: deploy-app\nversion: v1.0.0\n---',
          },
        ],
        correct: [
          {
            description: 'Standard semantic version',
            code: '---\nname: deploy-app\nversion: 1.0.0\n---',
          },
          {
            description: 'Prerelease version',
            code: '---\nname: deploy-app\nversion: 0.3.1-beta.1\n---',
            language: 'yaml',
          },
        ],
      },
      howToFix: 'Use a complete version such as `1.0.0` or omit the field.',
      relatedRules: ['skill-name', 'skill-model'],
    },
  },
  validate: (context: RuleContext) => {
    // Extract frontmatter
    const { frontmatter } = extractFrontmatter(context.fileContent);

    if (!frontmatter || !frontmatter.version) {
      return; // Field not present or optional - version is optional
    }

    // Delegate to Zod schema validator for 'version' field
    const versionSchema = SkillFrontmatterSchema.shape.version;
    const result = versionSchema.safeParse(frontmatter.version);

    if (!result.success) {
      // Report first error with proper context
      const line = getFrontmatterFieldLine(context.fileContent, 'version');
      context.report({
        message: result.error.issues[0].message,
        line,
      });
    }
  },
};
