import '../../../src/rules';
import { rule } from '../../../src/rules/output-styles/output-style-examples';
import { validateConfig } from '../../../src/utils/config/types';

describe('output-style-examples', () => {
  it('accepts the legacy ID and warns only when explicitly enabled', () => {
    expect(rule.meta.severity).toBe('off');
    expect(validateConfig({ rules: { 'output-style-examples': 'off' } })).toEqual([]);
    expect(validateConfig({ rules: { 'output-style-examples': 'error' } })).toEqual([
      expect.objectContaining({
        severity: 'warning',
        message: expect.stringContaining('deprecated'),
      }),
    ]);
  });
});
