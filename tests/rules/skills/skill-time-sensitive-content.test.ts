/**
 * Tests for skill-time-sensitive-content rule
 */

import { ClaudeLintRuleTester } from '../../helpers/rule-tester';
import { rule } from '../../../src/rules/skills/skill-time-sensitive-content';

const ruleTester = new ClaudeLintRuleTester();

const MONTH_NAMES = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];

/** Returns a named date string 30 days ago (e.g. "January 15, 2026") */
function getRecentDateString(): string {
  const d = new Date();
  d.setDate(d.getDate() - 30);
  return `${MONTH_NAMES[d.getMonth()]} ${d.getDate()}, ${d.getFullYear()}`;
}

/** Returns an ISO date string 30 days ago (e.g. "2026-01-15") */
function getRecentISODate(): string {
  const d = new Date();
  d.setDate(d.getDate() - 30);
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${d.getFullYear()}-${month}-${day}`;
}

describe('skill-time-sensitive-content', () => {
  it.each(['\n', '\r\n'])('counts frontmatter and blank lines with %j', async (eol) => {
    const content = [
      '---',
      'name: docs',
      'description: Daily',
      '---',
      '',
      '',
      'Updated today',
      'Last updated 2001-01-05',
    ].join(eol);
    await ruleTester.run('skill-time-sensitive-content', rule, {
      valid: [],
      invalid: [
        {
          filePath: 'SKILL.md',
          content,
          errors: [
            { message: 'Updated today', line: 7 },
            { message: '2001-01-05', line: 8 },
          ],
        },
      ],
    });
  });

  const header = '---\nname: docs\n---\n';
  it.each([
    '2099-01-01 followed by 2001-01-05',
    'January 1, 2099 or January 1, 2001',
    'January 1, 2099 or 2001-02-01',
    'April 31, 2001 then 2000-02-29',
    '2000-02-29 and January 1, 2001 and 2020-10-01',
    'February 29, 2000',
    'Revised in 1999-12-01',
    'January 1, 1998',
  ])('reports the line once if any date is stale in %j', async (content) => {
    await ruleTester.run('skill-time-sensitive-content', rule, {
      valid: [],
      invalid: [
        {
          filePath: 'SKILL.md',
          content: header + content,
          errors: [{ message: content, line: 4 }],
        },
      ],
    });
  });

  it('rejects impossible dates before comparing age', async () => {
    await ruleTester.run('skill-time-sensitive-content', rule, {
      valid: [
        'January 0, 2000',
        'January 32, 2000',
        '2001-02-29',
        '2001-02-30',
        'April 31, 2001',
        'February 29 1900',
        'February 29, 2001',
        '2000-04-31',
        'April 31, 2001 and 2099-01-01',
      ].map((content) => ({ filePath: 'SKILL.md', content: header + content })),
      invalid: [],
    });
  });

  it('counts whole calendar days at the configured threshold', async () => {
    jest.useFakeTimers().setSystemTime(new Date(2024, 2, 1, 18, 30));
    try {
      await ruleTester.run('skill-time-sensitive-content', rule, {
        valid: [
          { filePath: 'SKILL.md', content: header + '2024-02-29', options: { maxAgeDays: 1 } },
        ],
        invalid: [
          {
            filePath: 'SKILL.md',
            content: header + '2024-02-28',
            options: { maxAgeDays: 1 },
            errors: [{ message: '2024-02-28', line: 4 }],
          },
        ],
      });
    } finally {
      jest.useRealTimers();
    }
  });

  it('should pass validation tests', async () => {
    await ruleTester.run('skill-time-sensitive-content', rule, {
      valid: [
        // No time-sensitive content
        {
          content: '---\nname: my-skill\n---\n# Skill\n\nThis is a skill for validating files.',
          filePath: '/test/SKILL.md',
        },

        // Time references in code blocks (acceptable)
        {
          content:
            '---\nname: my-skill\n---\n# Skill\n\nUse this in recent versions of the software.',
          filePath: '/test/SKILL.md',
        },

        // Not a SKILL.md file
        {
          content: 'Today we will learn about programming.',
          filePath: '/test/README.md',
        },

        // No frontmatter (no body to check)
        {
          content: '# Skill\n\nToday is a great day',
          filePath: '/test/SKILL.md',
        },

        // Recent date (within default 180-day threshold) should NOT be flagged
        {
          content: `---\nname: my-skill\n---\n# Skill\n\nUpdated on ${getRecentDateString()}`,
          filePath: '/test/SKILL.md',
        },

        // Recent ISO date should NOT be flagged
        {
          content: `---\nname: my-skill\n---\n# Skill\n\nVersion 3.0 released ${getRecentISODate()}`,
          filePath: '/test/SKILL.md',
        },
      ],

      invalid: [
        // Contains "today"
        {
          content: '---\nname: my-skill\n---\n# Skill\n\nToday we released version 2.0',
          filePath: '/test/SKILL.md',
          errors: [
            {
              message: 'Time-sensitive content:',
            },
          ],
        },

        // Contains "yesterday"
        {
          content: '---\nname: my-skill\n---\n# Skill\n\nYesterday the bug was fixed',
          filePath: '/test/SKILL.md',
          errors: [
            {
              message: 'Time-sensitive content:',
            },
          ],
        },

        // Contains "this week"
        {
          content: '---\nname: my-skill\n---\n# Skill\n\nThis week we are adding new features',
          filePath: '/test/SKILL.md',
          errors: [
            {
              message: 'Time-sensitive content:',
            },
          ],
        },

        // Contains specific date
        {
          content: '---\nname: my-skill\n---\n# Skill\n\nReleased on January 15, 2024',
          filePath: '/test/SKILL.md',
          errors: [
            {
              message: 'Time-sensitive content:',
            },
          ],
        },

        // Contains ISO date
        {
          content: '---\nname: my-skill\n---\n# Skill\n\nVersion 2.0 released 2024-01-15',
          filePath: '/test/SKILL.md',
          errors: [
            {
              message: 'Time-sensitive content:',
            },
          ],
        },
      ],
    });
  });
});
