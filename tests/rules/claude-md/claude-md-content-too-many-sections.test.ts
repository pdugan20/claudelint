/**
 * Tests for claude-md-content-too-many-sections rule
 */

import { ClaudeLintRuleTester } from '../../helpers/rule-tester';
import { rule } from '../../../src/rules/claude-md/claude-md-content-too-many-sections';

const ruleTester = new ClaudeLintRuleTester();

describe('claude-md-content-too-many-sections', () => {
  it('should pass validation tests', async () => {
    await ruleTester.run('claude-md-content-too-many-sections', rule, {
      valid: [
        // File with reasonable number of sections
        {
          content: `# Heading 1
## Section 1
Content here.

## Section 2
More content.

## Section 3
Even more content.`,
          filePath: '/project/CLAUDE.md',
        },

        // Exactly at threshold (40 sections)
        {
          content: Array(40)
            .fill(0)
            .map((_, i) => `## Section ${i + 1}\nContent.`)
            .join('\n\n'),
          filePath: '/project/CLAUDE.md',
        },

        // AGENTS.md exactly at threshold (40 sections)
        {
          content: Array(40)
            .fill(0)
            .map((_, i) => `## Section ${i + 1}\nContent.`)
            .join('\n\n'),
          filePath: '/project/AGENTS.md',
        },

        // Rules file (should be ignored)
        {
          content: Array(30)
            .fill(0)
            .map((_, i) => `## Section ${i + 1}`)
            .join('\n\n'),
          filePath: '/project/.claude/rules/api.md',
        },

        // Non-CLAUDE.md file (should be ignored)
        {
          content: Array(30)
            .fill(0)
            .map((_, i) => `## Section ${i + 1}`)
            .join('\n\n'),
          filePath: '/project/README.md',
        },

        // Custom maxSections option
        {
          content: Array(15)
            .fill(0)
            .map((_, i) => `## Section ${i + 1}`)
            .join('\n\n'),
          filePath: '/project/CLAUDE.md',
          options: { maxSections: 15 },
        },
      ],

      invalid: [
        // AGENTS.md read in place of CLAUDE.md
        {
          content: Array(45)
            .fill(0)
            .map((_, i) => `## Section ${i + 1}\nContent.`)
            .join('\n\n'),
          filePath: '/project/AGENTS.md',
          errors: [
            {
              message: 'Too many sections (45, max 40)',
            },
          ],
        },

        // Too many sections (default threshold 40)
        {
          content: Array(45)
            .fill(0)
            .map((_, i) => `## Section ${i + 1}\nContent.`)
            .join('\n\n'),
          filePath: '/project/CLAUDE.md',
          errors: [
            {
              message: 'Too many sections (45, max 40)',
            },
          ],
        },

        // Way too many sections
        {
          content: Array(60)
            .fill(0)
            .map((_, i) => `# Heading ${i + 1}`)
            .join('\n'),
          filePath: '/project/CLAUDE.md',
          errors: [
            {
              message: 'Too many sections (60, max 40)',
            },
          ],
        },

        // Custom maxSections exceeded
        {
          content: Array(11)
            .fill(0)
            .map((_, i) => `## Section ${i + 1}`)
            .join('\n\n'),
          filePath: '/project/CLAUDE.md',
          options: { maxSections: 10 },
          errors: [
            {
              message: 'Too many sections (11, max 10)',
            },
          ],
        },
      ],
    });
  });
});
