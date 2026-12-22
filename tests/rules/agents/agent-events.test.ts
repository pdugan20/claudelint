import '../../../src/rules';
import { rule } from '../../../src/rules/agents/agent-events';
import { validateConfig } from '../../../src/utils/config/types';

describe('agent-events', () => {
  it('accepts the legacy ID and warns only when explicitly enabled', () => {
    expect(rule.meta.severity).toBe('off');
    expect(validateConfig({ rules: { 'agent-events': 'off' } })).toEqual([]);
    expect(validateConfig({ rules: { 'agent-events': 'error' } })).toEqual([
      expect.objectContaining({
        severity: 'warning',
        message: expect.stringContaining('deprecated'),
      }),
    ]);
  });
});
