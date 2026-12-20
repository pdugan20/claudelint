/**
 * Tests for settings-file-path-not-found rule
 */

import { writeFile } from 'fs/promises';
import { join } from 'path';
import { setupTestDir } from '../../helpers/test-utils';
import { ClaudeLintRuleTester } from '../../helpers/rule-tester';
import { rule } from '../../../src/rules/settings/settings-file-path-not-found';

const ruleTester = new ClaudeLintRuleTester();

describe('settings-file-path-not-found', () => {
  const { getTestDir } = setupTestDir();

  it('checks relative helper files under the project root', async () => {
    const filePath = join(getTestDir(), '.claude', 'settings.json');
    await writeFile(join(getTestDir(), 'helper.sh'), '');
    await ruleTester.run('settings-file-path-not-found', rule, {
      valid: [{ filePath, content: JSON.stringify({ apiKeyHelper: './helper.sh' }) }],
      invalid: [
        {
          filePath,
          content: JSON.stringify({ apiKeyHelper: './missing.sh' }),
          errors: [{ message: 'apiKeyHelper file not found: ./missing.sh' }],
        },
      ],
    });
  });

  it('should pass when no file paths specified', async () => {
    await ruleTester.run('settings-file-path-not-found', rule, {
      valid: [
        {
          filePath: '/test/.claude/settings.json',
          content: JSON.stringify({
            permissions: [],
          }),
        },
      ],
      invalid: [],
    });
  });

  it('should skip paths with variable expansion', async () => {
    await ruleTester.run('settings-file-path-not-found', rule, {
      valid: [
        {
          filePath: '/test/.claude/settings.json',
          content: JSON.stringify({
            apiKeyHelper: '${HOME}/.config/api-key.sh',
            outputStyle: '$HOME/.config/output.md',
          }),
        },
      ],
      invalid: [],
    });
  });

  it('should skip non-settings.json files', async () => {
    await ruleTester.run('settings-file-path-not-found', rule, {
      valid: [
        {
          filePath: '/test/random.json',
          content: JSON.stringify({
            apiKeyHelper: '/does/not/exist.sh',
          }),
        },
      ],
      invalid: [],
    });
  });

  it('should handle invalid JSON gracefully', async () => {
    await ruleTester.run('settings-file-path-not-found', rule, {
      valid: [
        {
          filePath: '/test/.claude/settings.json',
          content: 'invalid json{',
        },
      ],
      invalid: [],
    });
  });

  it('should skip when apiKeyHelper is not a string', async () => {
    await ruleTester.run('settings-file-path-not-found', rule, {
      valid: [
        {
          filePath: '/test/.claude/settings.json',
          content: JSON.stringify({
            apiKeyHelper: 123,
          }),
        },
      ],
      invalid: [],
    });
  });

  it('should not treat outputStyle names as file paths', async () => {
    await ruleTester.run('settings-file-path-not-found', rule, {
      valid: [
        {
          filePath: '/test/.claude/settings.json',
          content: JSON.stringify({
            outputStyle: 'i-have-adhd',
          }),
        },
        {
          filePath: '/test/.claude/settings.json',
          content: JSON.stringify({
            outputStyle: 'Explanatory',
          }),
        },
      ],
      invalid: [],
    });
  });
});
