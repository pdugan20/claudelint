/**
 * Tests for skill-description-max-length rule
 */

import { ClaudeLintRuleTester } from '../../helpers/rule-tester';
import { rule } from '../../../src/rules/skills/skill-description-max-length';

const ruleTester = new ClaudeLintRuleTester();

describe('skill-description-max-length', () => {
  it('counts one character for each Unicode code point at the boundary', async () => {
    const glyph = '\u{1F4CA}';
    const filePath = 'SKILL.md';
    const sample = (n: number) => ({
      filePath,
      options: { maxLength: 10 },
      content: '---\nname: demo\ndescription: ' + glyph.repeat(n) + '\n---\n# Demo',
    });
    await ruleTester.run('skill-description-max-length', rule, {
      valid: [sample(10)],
      invalid: [{ ...sample(11), errors: [{ message: '11/10 characters' }] }],
    });
  });

  it('should pass for short descriptions', async () => {
    await ruleTester.run('skill-description-max-length', rule, {
      valid: [
        {
          filePath: '/test/.claude/skills/my-skill/SKILL.md',
          content: `---
name: my-skill
description: A concise skill description.
---

# My Skill`,
        },
      ],
      invalid: [],
    });
  });

  it('should warn for descriptions exceeding 1024 characters', async () => {
    const longDescription = 'A'.repeat(1025);

    await ruleTester.run('skill-description-max-length', rule, {
      valid: [],
      invalid: [
        {
          filePath: '/test/.claude/skills/my-skill/SKILL.md',
          content: `---
name: my-skill
description: ${longDescription}
---

# My Skill`,
          errors: [
            {
              message: `Description too long (1025/1024 characters)`,
            },
          ],
        },
      ],
    });
  });

  it('should pass for exactly 1024 characters', async () => {
    const exactDescription = 'B'.repeat(1024);

    await ruleTester.run('skill-description-max-length', rule, {
      valid: [
        {
          filePath: '/test/.claude/skills/my-skill/SKILL.md',
          content: `---
name: my-skill
description: ${exactDescription}
---

# My Skill`,
        },
      ],
      invalid: [],
    });
  });

  it('should skip files without frontmatter', async () => {
    await ruleTester.run('skill-description-max-length', rule, {
      valid: [
        {
          filePath: '/test/.claude/skills/my-skill/SKILL.md',
          content: '# My Skill\n\nNo frontmatter here.',
        },
      ],
      invalid: [],
    });
  });

  it('should skip non-SKILL.md files', async () => {
    await ruleTester.run('skill-description-max-length', rule, {
      valid: [
        {
          filePath: '/test/.claude/skills/my-skill/README.md',
          content: `---
name: my-skill
description: ${'X'.repeat(600)}
---`,
        },
      ],
      invalid: [],
    });
  });
});
