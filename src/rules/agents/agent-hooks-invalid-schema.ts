import { Rule } from '../../types/rule';

export const rule: Rule = {
  meta: {
    id: 'agent-hooks-invalid-schema',
    name: 'Agent Hooks Invalid Schema',
    description: 'Deprecated. Use agent-hooks to validate hooks in agent frontmatter.',
    category: 'Agents',
    severity: 'off',
    fixable: false,
    deprecated: {
      reason: 'Use agent-hooks to validate hooks in agent frontmatter.',
      replacedBy: 'agent-hooks',
      removeInVersion: '2.0.0',
    },
    since: '0.2.0',
    docUrl: 'https://claudelint.com/rules/agents/agent-hooks-invalid-schema',
    docs: {
      recommended: false,
      summary: 'Use agent-hooks to validate hooks in agent frontmatter.',
      rationale: 'This ID is retained for compatibility with existing configurations until v2.',
      details:
        'Agent hooks live in Markdown frontmatter. The `agent-hooks` rule checks event names, matcher groups and handler fields together. This legacy ID never ran an independent check. The ID remains available until v2.',
      examples: { incorrect: [], correct: [] },
      howToFix:
        'Remove `agent-hooks-invalid-schema` from your configuration. To customize hook validation, set the severity of `agent-hooks`. Keep any existing `agent-hooks` setting.',
      relatedRules: ['agent-hooks'],
    },
  },
  validate: () => {
    // Retain the ID for configuration validation and migration.
  },
};
