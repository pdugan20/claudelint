import { symlink, writeFile } from 'fs/promises';
import { join } from 'path';
import { ClaudeLintRuleTester } from '../../helpers/rule-tester';
import { setupTestDir } from '../../helpers/test-utils';
import { rule } from '../../../src/rules/claude-md/claude-md-rules-circular-symlink';

const ruleTester = new ClaudeLintRuleTester();

describe('claude-md-rules-circular-symlink', () => {
  const { getTestDir } = setupTestDir();

  it('distinguishes circular, missing and finite symlink chains', async () => {
    const root = getTestDir();
    const filePath = join(root, 'CLAUDE.md');
    await writeFile(join(root, 'notes.md'), '# Notes');
    await symlink('two.md', join(root, 'one.md'));
    await symlink('one.md', join(root, 'two.md'));
    await symlink('missing.md', join(root, 'broken.md'));
    await symlink('notes.md', join(root, 'alias.md'));
    await symlink(join(root, 'alias.md'), join(root, 'outer.md'));
    await ruleTester.run('claude-md-rules-circular-symlink', rule, {
      valid: [
        { filePath, content: '# No imports' },
        { filePath, content: '@broken.md\n@notes.md\n@missing.md' },
        { filePath, content: '@outer.md', options: { maxSymlinkDepth: 2 } },
      ],
      invalid: [
        {
          filePath,
          content: '# Links\n@one.md',
          errors: [{ message: 'Circular symlink detected: one.md', line: 2 }],
        },
        {
          filePath,
          content: '@outer.md',
          options: { maxSymlinkDepth: 1 },
          errors: [{ message: 'Symlink depth exceeds 1', line: 1 }],
        },
      ],
    });
  });
});
