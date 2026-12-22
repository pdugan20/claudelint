import type { MockedFunction } from 'vitest';
/**
 * Tests for skill-cross-reference-invalid rule
 */

import { ClaudeLintRuleTester } from '../../helpers/rule-tester';
import { rule } from '../../../src/rules/skills/skill-cross-reference-invalid';

vi.mock('fs', async (importOriginal) => {
  const actual = await importOriginal<typeof import('fs')>();
  return {
    ...actual,
    existsSync: vi.fn(),
  };
});

import * as fs from 'fs';
const mockExistsSync = fs.existsSync as MockedFunction<typeof fs.existsSync>;

const ruleTester = new ClaudeLintRuleTester();

describe('skill-cross-reference-invalid', () => {
  it('resolves encoded destinations and ignores example links', async () => {
    const filePath = '/test/skills/current/SKILL.md';
    mockExistsSync.mockImplementation((p) =>
      /\/skills\/other guide( \(draft\))?\/SKILL\.md$/.test(String(p).replace(/\\/g, '/'))
    );
    await ruleTester.run('skill-cross-reference-invalid', rule, {
      valid: [
        {
          filePath,
          content:
            '[Guide](<../other guide (draft)/SKILL.md>)\n[Guide](../other%20guide%20%28draft%29/SKILL.md)\n``[Fake](../missing/SKILL.md)``\n[Guide](../other%20guide/SKILL.md)\n[Title](<../other guide/SKILL.md#intro> "Read")\n~~~~md\n[Fake](../example/SKILL.md)\n~~~~',
        },
      ],
      invalid: [
        {
          filePath,
          content: '## More\n[Guide](../missing%20guide/SKILL.md?example#part "Read")',
          errors: [{ message: '../missing guide/SKILL.md', line: 2 }],
        },
      ],
    });
  });

  afterEach(() => {
    mockExistsSync.mockReset();
  });

  it('should pass when cross-referenced skills exist', async () => {
    mockExistsSync.mockReturnValue(true);

    await ruleTester.run('skill-cross-reference-invalid', rule, {
      valid: [
        {
          filePath: '/test/skills/my-skill/SKILL.md',
          content: `---
name: my-skill
description: A test skill
---

# My Skill

## See Also

- [other-skill](../other-skill/SKILL.md) - Does other things`,
        },
      ],
      invalid: [],
    });
  });

  it('should warn when cross-referenced skill does not exist', async () => {
    mockExistsSync.mockReturnValue(false);

    await ruleTester.run('skill-cross-reference-invalid', rule, {
      valid: [],
      invalid: [
        {
          filePath: '/test/skills/my-skill/SKILL.md',
          content: `---
name: my-skill
description: A test skill
---

# My Skill

## See Also

- [deleted-skill](../deleted-skill/SKILL.md) - Was removed`,
          errors: [
            {
              message: 'Cross-reference to non-existent skill: ../deleted-skill/SKILL.md',
            },
          ],
        },
      ],
    });
  });

  it('should skip non-SKILL.md files', async () => {
    await ruleTester.run('skill-cross-reference-invalid', rule, {
      valid: [
        {
          filePath: '/test/skills/my-skill/README.md',
          content: '- [bad](../nonexistent/SKILL.md)',
        },
      ],
      invalid: [],
    });
  });

  it('should skip non-skill links', async () => {
    await ruleTester.run('skill-cross-reference-invalid', rule, {
      valid: [
        {
          filePath: '/test/skills/my-skill/SKILL.md',
          content: `---
name: my-skill
description: A test skill
---

# My Skill

See [docs](https://example.com) and [guide](./references/guide.md).`,
        },
      ],
      invalid: [],
    });
  });

  it('should detect multiple broken cross-references', async () => {
    mockExistsSync.mockReturnValue(false);

    await ruleTester.run('skill-cross-reference-invalid', rule, {
      valid: [],
      invalid: [
        {
          filePath: '/test/skills/my-skill/SKILL.md',
          content: `---
name: my-skill
description: A test skill
---

# My Skill

## See Also

- [skill-a](../skill-a/SKILL.md)
- [skill-b](../skill-b/SKILL.md)`,
          errors: [
            {
              message: 'Cross-reference to non-existent skill: ../skill-a/SKILL.md',
            },
            {
              message: 'Cross-reference to non-existent skill: ../skill-b/SKILL.md',
            },
          ],
        },
      ],
    });
  });
});
