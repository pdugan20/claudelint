import { Rule } from '../../types/rule';

export const rule: Rule = {
  meta: {
    id: 'agent-events',
    name: 'Agent Events Format',
    description: 'Deprecated. Agent frontmatter has no events field.',
    category: 'Agents',
    severity: 'off',
    fixable: false,
    deprecated: {
      reason: 'Agent frontmatter has no events field.',

      removeInVersion: '2.0.0',
    },
    since: '0.2.0',
    docUrl: 'https://claudelint.com/rules/agents/agent-events',
    docs: {
      recommended: false,
      summary: 'Agent frontmatter has no events field.',
      rationale: 'This ID is retained for compatibility with existing configurations until v2.',
      details:
        'Claude Code defines agent hooks under `hooks`. The agent schema has no `events` field, so this rule never checked event names or enforced a limit. The ID remains available until v2.',
      examples: { incorrect: [], correct: [] },
      howToFix: 'Remove `agent-events` from your configuration. No replacement is required.',
      relatedRules: ['agent-hooks'],
    },
  },
  validate: () => {
    // Retain the ID for configuration validation and migration.
  },
};
