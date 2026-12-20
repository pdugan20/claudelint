/**
 * Tests for output-style-body-too-short rule
 */

import { ClaudeLintRuleTester } from '../../helpers/rule-tester';
import { rule } from '../../../src/rules/output-styles/output-style-body-too-short';

const ruleTester = new ClaudeLintRuleTester();

describe('output-style-body-too-short', () => {
  it('counts one character for each Unicode code point at the boundary', async () => {
    const glyph = '\u{1F4CA}';
    const filePath = '.claude/output-styles/demo.md';
    const sample = (n: number) => ({
      filePath,
      options: { minLength: 10 },
      content: '---\nname: demo\n---\n' + glyph.repeat(n),
    });
    await ruleTester.run('output-style-body-too-short', rule, {
      valid: [sample(10)],
      invalid: [{ ...sample(9), errors: [{ message: '9/10 characters' }] }],
    });
  });

  it('should pass validation tests', async () => {
    await ruleTester.run('output-style-body-too-short', rule, {
      valid: [
        {
          filePath: '.claude/output-styles/test-style/test-style.md',
          content: `---
name: test-style
description: Test output style
---

# Guidelines

This is a detailed output style with substantial body content that provides comprehensive formatting guidelines and examples for users.`,
        },
        {
          filePath: '.claude/output-styles/test-style/test-style.md',
          options: { minLength: 20 },
          content: `---
name: test-style
description: Test output style
---

This is long enough for custom threshold.`,
        },
      ],
      invalid: [
        {
          filePath: '.claude/output-styles/test-style/test-style.md',
          content: `---
name: test-style
description: Test output style
---

Short body.`,
          errors: [{ message: 'Body too short' }],
        },
        {
          filePath: '.claude/output-styles/test-style/test-style.md',
          options: { minLength: 150 },
          content: `---
name: test-style
description: Test output style
---

This is a medium-length body that is longer than 50 characters but not 150.`,
          errors: [{ message: '/150 characters)' }],
        },
        {
          filePath: '.claude/output-styles/test-style/test-style.md',
          content: `---
name: test-style
description: Test output style
---
`,
          errors: [{ message: 'Body too short' }],
        },
      ],
    });
  });
});
