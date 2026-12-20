/**
 * Tests for skill-referenced-file-not-found rule
 */

import { ClaudeLintRuleTester } from '../../helpers/rule-tester';
import { rule } from '../../../src/rules/skills/skill-referenced-file-not-found';
import { mkdtempSync, mkdirSync, rmSync, writeFileSync } from 'fs';
import { tmpdir } from 'os';
import { join } from 'path';

const ruleTester = new ClaudeLintRuleTester();

describe('skill-referenced-file-not-found', () => {
  it('should pass when no markdown links present', async () => {
    await ruleTester.run('skill-referenced-file-not-found', rule, {
      valid: [
        {
          filePath: '/test/.claude/skills/my-skill/SKILL.md',
          content: `---
name: my-skill
description: Test skill
---

# Usage

This skill has no file references.`,
        },
      ],
      invalid: [],
    });
  });

  it('should skip non-SKILL.md files', async () => {
    await ruleTester.run('skill-referenced-file-not-found', rule, {
      valid: [
        {
          filePath: '/test/.claude/skills/my-skill/README.md',
          content: '[broken link](./does-not-exist.md)',
        },
      ],
      invalid: [],
    });
  });

  it('should skip external URLs', async () => {
    await ruleTester.run('skill-referenced-file-not-found', rule, {
      valid: [
        {
          filePath: '/test/.claude/skills/my-skill/SKILL.md',
          content: `---
name: my-skill
description: Test skill
---

# Usage

See [docs](https://example.com) for more info.`,
        },
      ],
      invalid: [],
    });
  });

  it('should skip anchor links', async () => {
    await ruleTester.run('skill-referenced-file-not-found', rule, {
      valid: [
        {
          filePath: '/test/.claude/skills/my-skill/SKILL.md',
          content: `---
name: my-skill
description: Test skill
---

# Usage

See [section](#heading) for details.`,
        },
      ],
      invalid: [],
    });
  });

  it('should skip absolute paths', async () => {
    await ruleTester.run('skill-referenced-file-not-found', rule, {
      valid: [
        {
          filePath: '/test/.claude/skills/my-skill/SKILL.md',
          content: `---
name: my-skill
description: Test skill
---

# Usage

See [file](/etc/passwd) for details.`,
        },
      ],
      invalid: [],
    });
  });

  it('should skip mailto links', async () => {
    await ruleTester.run('skill-referenced-file-not-found', rule, {
      valid: [
        {
          filePath: '/test/.claude/skills/my-skill/SKILL.md',
          content: `---
name: my-skill
description: Test skill
---

# Usage

Contact [support](mailto:user@example.com).`,
        },
      ],
      invalid: [],
    });
  });

  it('should validate links without ./ prefix', async () => {
    await ruleTester.run('skill-referenced-file-not-found', rule, {
      valid: [],
      invalid: [
        {
          filePath: '/test/.claude/skills/my-skill/SKILL.md',
          content: `---
name: my-skill
description: Test skill
---

# Usage

See [guide](references/guide.md) for details.`,
          errors: [
            {
              message: 'Referenced file not found: references/guide.md',
            },
          ],
        },
      ],
    });
  });

  describe('with files on disk', () => {
    let skillDir: string;
    let skillPath: string;

    beforeAll(() => {
      const root = mkdtempSync(join(tmpdir(), 'claudelint-skill-links-'));
      skillDir = join(root, '.claude', 'skills', 'my-skill');
      mkdirSync(join(skillDir, 'references'), { recursive: true });
      writeFileSync(join(skillDir, 'references', 'guide.md'), '# Guide\n\n## Compare the score\n');
      writeFileSync(join(skillDir, 'references', 'my guide.md'), '# Spaced\n');
      skillPath = join(skillDir, 'SKILL.md');
    });

    afterAll(() => {
      rmSync(join(skillDir, '..', '..', '..'), { recursive: true, force: true });
    });

    const skill = (body: string) =>
      `---\nname: my-skill\ndescription: Test skill\n---\n\n# Usage\n\n${body}`;

    it('accepts links to existing files, including heading fragments and titles', async () => {
      await ruleTester.run('skill-referenced-file-not-found', rule, {
        valid: [
          { filePath: skillPath, content: skill('See [guide](references/guide.md).') },
          {
            filePath: skillPath,
            content: skill('See [score](references/guide.md#compare-the-score).'),
          },
          {
            filePath: skillPath,
            content: skill('See [score](./references/guide.md?plain=1#L3).'),
          },
          {
            filePath: skillPath,
            content: skill('See [guide](references/guide.md "The guide").'),
          },
          { filePath: skillPath, content: skill('See [spaced](references/my%20guide.md).') },
          { filePath: skillPath, content: skill('See [spaced](<references/my guide.md>).') },
        ],
        invalid: [],
      });
    });

    it('keeps link labels within a single paragraph', async () => {
      await ruleTester.run('skill-referenced-file-not-found', rule, {
        valid: [
          '[Example\n \n](missing.md)',
          '[Example\n# Heading](missing.md)',
          '- [Example\n- Next](missing.md)',
        ].map((body) => ({ filePath: skillPath, content: skill(body) })),
        invalid: [
          {
            filePath: skillPath,
            content: skill('[See the\n chapter](missing.md)'),
            errors: [{ message: 'Referenced file not found: missing.md', line: 8 }],
          },
        ],
      });
    });

    it('checks the target when a title contains escaped quotes or a literal link', async () => {
      await ruleTester.run('skill-referenced-file-not-found', rule, {
        valid: [
          {
            filePath: skillPath,
            content: skill('[Guide](references/guide.md "See [Example](missing.md)")'),
          },
        ],
        invalid: [
          {
            filePath: skillPath,
            content: skill('[Guide](references/missing.md "A \\"quoted\\" title")'),
            errors: [{ message: 'Referenced file not found: references/missing.md', line: 8 }],
          },
        ],
      });
    });

    it('reports a missing file after a title containing a literal backtick', async () => {
      await ruleTester.run('skill-referenced-file-not-found', rule, {
        valid: [],
        invalid: [
          {
            filePath: skillPath,
            content: skill(
              '[Guide](references/guide.md "The ` character") [Missing](missing.md) and `example`'
            ),
            errors: [{ message: 'Referenced file not found: missing.md', line: 8 }],
          },
        ],
      });
    });

    it('still reports a missing file when the link has a heading fragment', async () => {
      await ruleTester.run('skill-referenced-file-not-found', rule, {
        valid: [],
        invalid: [
          {
            filePath: skillPath,
            content: skill('See [missing](references/missing.md#some-heading).'),
            errors: [{ message: 'Referenced file not found: references/missing.md' }],
          },
        ],
      });
    });
  });
});
