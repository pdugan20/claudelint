import { writeFile } from 'fs/promises';
import { join } from 'path';
import { ClaudeLintRuleTester } from '../../helpers/rule-tester';
import { setupTestDir } from '../../helpers/test-utils';
import { rule } from '../../../src/rules/claude-md/claude-md-import-read-failed';
import * as files from '../../../src/utils/filesystem/files';

const ruleTester = new ClaudeLintRuleTester();

describe('claude-md-import-read-failed', () => {
  const { getTestDir } = setupTestDir();

  it('distinguishes a failed read from a missing import', async () => {
    const filePath = join(getTestDir(), 'CLAUDE.md');
    await writeFile(join(getTestDir(), 'notes.md'), '# Notes');
    const read = jest
      .spyOn(files, 'readFileContent')
      .mockRejectedValueOnce(new Error('Read failed'));
    try {
      await ruleTester.run('claude-md-import-read-failed', rule, {
        valid: [{ filePath, content: '# No imports' }],
        invalid: [
          {
            filePath,
            content: '# Notes\n@notes.md',
            errors: [{ message: 'Failed to read imported file: Read failed', line: 2 }],
          },
        ],
      });
    } finally {
      read.mockRestore();
    }
    await ruleTester.run('claude-md-import-read-failed', rule, {
      valid: [
        { filePath, content: '@notes.md' },
        { filePath, content: '@missing.md' },
      ],
      invalid: [],
    });
  });
});
