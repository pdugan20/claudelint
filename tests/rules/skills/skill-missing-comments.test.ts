import '../../../src/rules';
import { ClaudeLintRuleTester } from '../../helpers/rule-tester';
import { rule } from '../../../src/rules/skills/skill-missing-comments';
import { ConfigResolver } from '../../../src/utils/config/resolver';
import { validateConfig } from '../../../src/utils/config/types';
import type { DiagnosticCollector } from '../../../src/utils/diagnostics';

describe('skill-missing-comments', () => {
  it('accepts the legacy ID and warns only when explicitly enabled', () => {
    expect(rule.meta.severity).toBe('off');
    expect(validateConfig({ rules: { 'skill-missing-comments': 'off' } })).toEqual([]);
    expect(validateConfig({ rules: { 'skill-missing-comments': 'error' } })).toEqual([
      expect.objectContaining({
        severity: 'warning',
        message: expect.stringContaining('deprecated'),
      }),
    ]);
  });

  it('no longer reports a long script without comments', async () => {
    await new ClaudeLintRuleTester().run('skill-missing-comments', rule, {
      valid: [{ content: '#!/bin/bash\n' + 'ls -la\n'.repeat(15), filePath: '/test/a.sh' }],
      invalid: [],
    });
  });

  it('keeps a config that sets the old minLines option working', () => {
    const warn = vi.fn();
    const resolver = new ConfigResolver(
      { rules: { 'skill-missing-comments': { severity: 'warn', options: { minLines: 20 } } } },
      { warn } as unknown as DiagnosticCollector
    );
    expect(resolver.isRuleEnabled('skill-missing-comments', 'scripts/a.sh')).toBe(true);
    expect(warn).not.toHaveBeenCalled();
  });
});
