import '../../../src/rules';
import { rule } from '../../../src/rules/agents/agent-hooks-invalid-schema';
import { validateConfig } from '../../../src/utils/config/types';

describe('agent-hooks-invalid-schema', () => {
  it('accepts the legacy ID and warns only when explicitly enabled', () => {
    expect(rule.meta.severity).toBe('off');
    expect(validateConfig({ rules: { 'agent-hooks-invalid-schema': 'off' } })).toEqual([]);
    expect(validateConfig({ rules: { 'agent-hooks-invalid-schema': 'error' } })).toEqual([
      expect.objectContaining({
        severity: 'warning',
        message: expect.stringContaining('agent-hooks'),
      }),
    ]);
  });
});
