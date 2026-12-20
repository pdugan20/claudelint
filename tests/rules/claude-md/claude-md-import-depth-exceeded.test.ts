/**
 * Tests for claude-md-import-depth-exceeded rule
 */

import { ClaudeLintRuleTester } from '../../helpers/rule-tester';
import { rule } from '../../../src/rules/claude-md/claude-md-import-depth-exceeded';
import { writeFileSync, unlinkSync, mkdirSync, rmdirSync } from 'fs';
import { join } from 'path';
import { tmpdir } from 'os';

const ruleTester = new ClaudeLintRuleTester();

describe('claude-md-import-depth-exceeded', () => {
  it('checks the longest path to a shared import in either order', async () => {
    const filePath = join(testDir, 'CLAUDE.md');
    for (let i = 1; i < 5; i++)
      writeFileSync(join(rulesDir, 'level' + i + '.md'), '# Content\n\n@level' + (i + 1) + '.md');
    writeFileSync(join(rulesDir, 'level5.md'), '# End');
    const long = '@.claude/rules/level1.md';
    const short = '@.claude/rules/level4.md';
    await ruleTester.run('claude-md-import-depth-exceeded', rule, {
      valid: [{ filePath, content: short }],
      invalid: [
        { filePath, content: short + '\n' + long, errors: [{ message: 'level4.md:3', line: 2 }] },
        { filePath, content: long + '\n' + short, errors: [{ message: 'level4.md:3', line: 1 }] },
      ],
    });
  });

  const testDir = join(tmpdir(), 'claude-lint-test-import-depth');
  const rulesDir = join(testDir, '.claude', 'rules');

  beforeEach(() => {
    try {
      mkdirSync(rulesDir, { recursive: true });
    } catch {
      // Directory might already exist
    }
  });

  afterEach(() => {
    try {
      ['level1.md', 'level2.md', 'level3.md', 'level4.md', 'level5.md'].forEach((file) => {
        try {
          unlinkSync(join(rulesDir, file));
        } catch {
          // File might not exist
        }
      });
      rmdirSync(rulesDir);
      rmdirSync(join(testDir, '.claude'));
      rmdirSync(testDir);
    } catch {
      // Cleanup errors are not critical
    }
  });

  it('should pass validation tests', async () => {
    const mainFile = join(testDir, 'CLAUDE.md');
    const level1 = join(rulesDir, 'level1.md');
    const level2 = join(rulesDir, 'level2.md');
    const level3 = join(rulesDir, 'level3.md');
    const level4 = join(rulesDir, 'level4.md');

    // Create nested imports
    writeFileSync(level1, '@level2.md\n\n# Level 1');
    writeFileSync(level2, '@level3.md\n\n# Level 2');
    writeFileSync(level3, '@level4.md\n\n# Level 3');
    writeFileSync(level4, '# Level 4\n\nNo more imports');

    await ruleTester.run('claude-md-import-depth-exceeded', rule, {
      valid: [
        // Shallow import (1 level)
        {
          content: '@.claude/rules/level4.md',
          filePath: mainFile,
        },

        // No imports
        {
          content: '# No Imports',
          filePath: mainFile,
        },

        // Custom maxDepth option (higher threshold)
        {
          content: '@.claude/rules/level1.md',
          filePath: mainFile,
          options: { maxDepth: 10 },
        },
      ],

      invalid: [
        // Deep nesting exceeds default max (5 levels)
        // main -> level1 -> level2 -> level3 -> level4 (4 levels, within default)
        // Would need even deeper nesting to trigger with default

        // Custom low maxDepth
        {
          content: '@.claude/rules/level1.md',
          filePath: mainFile,
          options: { maxDepth: 1 },
          errors: [
            {
              message: 'Import depth exceeds maximum',
            },
          ],
        },

        // Another low maxDepth test
        {
          content: '@.claude/rules/level1.md',
          filePath: mainFile,
          options: { maxDepth: 2 },
          errors: [
            {
              message: 'exceeds maximum (2)',
            },
          ],
        },
      ],
    });
  });

  it('follows imports four hops deep by default, as Claude Code does', async () => {
    const mainFile = join(testDir, 'CLAUDE.md');
    // level1 -> level2 -> level3 -> level4, so CLAUDE.md -> level1 is four hops to level4.
    writeFileSync(join(rulesDir, 'level1.md'), '@level2.md\n\n# Level 1');
    writeFileSync(join(rulesDir, 'level2.md'), '@level3.md\n\n# Level 2');
    writeFileSync(join(rulesDir, 'level3.md'), '@level4.md\n\n# Level 3');
    writeFileSync(join(rulesDir, 'level4.md'), '# Level 4\n\nNo more imports');

    await ruleTester.run('claude-md-import-depth-exceeded', rule, {
      valid: [{ content: '@.claude/rules/level1.md', filePath: mainFile }],
      invalid: [],
    });

    // A fifth hop is past what Claude Code loads.
    writeFileSync(join(rulesDir, 'level4.md'), '@level5.md\n\n# Level 4');
    writeFileSync(join(rulesDir, 'level5.md'), '# Level 5');

    await ruleTester.run('claude-md-import-depth-exceeded', rule, {
      valid: [],
      invalid: [
        {
          content: '@.claude/rules/level1.md',
          filePath: mainFile,
          errors: [{ message: 'exceeds maximum (4)' }],
        },
      ],
    });
  });
});
