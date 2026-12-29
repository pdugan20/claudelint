import { Rule } from '../../types/rule';

export const rule: Rule = {
  meta: {
    id: 'skill-missing-comments',
    name: 'Skill Missing Comments',
    description: 'Deprecated. A comment count does not show whether a script is clear.',
    category: 'Skills',
    severity: 'off',
    fixable: false,
    deprecated: {
      reason: 'A comment count does not show whether a script is clear.',

      removeInVersion: '2.0.0',
    },
    since: '0.2.0',
    docUrl: 'https://claudelint.com/rules/skills/skill-missing-comments',
    docs: {
      recommended: false,
      summary: 'A comment count does not show whether a script is clear.',
      rationale: 'This ID is retained for compatibility with existing configurations until v2.',
      details:
        'This rule asked for a comment in any shell script longer than 10 lines. Any comment passed, so it rewarded filler, and comments that go stale mislead both people and agents. Use clear names, and describe what a script does and how to run it in SKILL.md. The ID remains available until v2.',
      examples: { incorrect: [], correct: [] },
      howToFix:
        'Remove `skill-missing-comments` from your configuration. No replacement is required.',
      relatedRules: ['skill-missing-shebang'],
    },
  },
  validate: () => {
    // Retain the ID for configuration validation and migration.
  },
};
