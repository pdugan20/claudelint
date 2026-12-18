/**
 * Tests for claude-md-size rule
 */

import { ClaudeLintRuleTester } from '../../helpers/rule-tester';
import { rule } from '../../../src/rules/claude-md/claude-md-size';
import { writeFileSync, unlinkSync, mkdirSync, rmdirSync } from 'fs';
import { join } from 'path';
import { tmpdir } from 'os';

const ruleTester = new ClaudeLintRuleTester();

describe('claude-md-size', () => {
  const testDir = join(tmpdir(), 'claude-lint-test-size');

  beforeEach(() => {
    try {
      mkdirSync(testDir, { recursive: true });
    } catch {
      // Directory might already exist
    }
  });

  afterEach(() => {
    try {
      const files = ['small.md', 'large.md', 'exact-threshold.md'];
      files.forEach((file) => {
        try {
          unlinkSync(join(testDir, file));
        } catch {
          // File might not exist
        }
      });
      rmdirSync(testDir);
    } catch {
      // Cleanup errors are not critical
    }
  });

  it('should pass validation tests', async () => {
    const smallFile = join(testDir, 'small.md');
    const largeFile = join(testDir, 'large.md');
    const exactThresholdFile = join(testDir, 'exact-threshold.md');

    writeFileSync(smallFile, 'Small content'.repeat(100)); // ~1.3KB
    writeFileSync(largeFile, 'x'.repeat(45000)); // 45KB
    writeFileSync(exactThresholdFile, 'x'.repeat(40000)); // Exactly 40KB

    await ruleTester.run('claude-md-size', rule, {
      valid: [
        // Small file under threshold
        {
          content: 'Small content',
          filePath: smallFile,
        },

        // Custom maxSize option (higher threshold)
        {
          content: 'x'.repeat(45000),
          filePath: largeFile,
          options: { maxSize: 50000 },
        },
      ],

      invalid: [
        // File exceeds default threshold (40KB)
        {
          content: 'x'.repeat(45000),
          filePath: largeFile,
          errors: [
            {
              message: 'File has 45000 characters (limit 40000)',
            },
          ],
        },

        // File at exact threshold (should warn)
        {
          content: 'x'.repeat(40000),
          filePath: exactThresholdFile,
          errors: [
            {
              message: '(limit 40000)',
            },
          ],
        },

        // Custom maxSize exceeded
        {
          content: 'x'.repeat(45000),
          filePath: largeFile,
          options: { maxSize: 30000 },
          errors: [
            {
              message: '(limit 30000)',
            },
          ],
        },
      ],
    });
  });

  it('counts characters, not bytes', async () => {
    // 30,000 two-byte characters: 60,000 bytes but only 30,000 characters.
    const accented = 'é'.repeat(30000);
    await ruleTester.run('claude-md-size', rule, {
      valid: [{ content: accented, filePath: join(testDir, 'small.md') }],
      invalid: [
        {
          content: accented,
          filePath: join(testDir, 'small.md'),
          options: { maxSize: 30000 },
          errors: [{ message: 'File has 30000 characters (limit 30000)' }],
        },
      ],
    });
  });

  it('skips files Claude Code does not read', async () => {
    await ruleTester.run('claude-md-size', rule, {
      valid: [
        { content: 'x'.repeat(45000), filePath: join(testDir, 'AGENTS.override.md') },
        { content: 'x'.repeat(45000), filePath: join(testDir, 'AGENTS.md'), targets: ['codex'] },
      ],
      invalid: [
        {
          content: 'x'.repeat(45000),
          filePath: join(testDir, 'AGENTS.md'),
          targets: ['claude-code', 'codex'],
          errors: [{ message: '(limit 40000)' }],
        },
      ],
    });
  });
});
