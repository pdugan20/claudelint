import { DEFAULT_MAX_SIZE } from '../../src/rules/claude-md/claude-md-size';
import { ClaudeMdValidator } from '../../src/validators/claude-md';
import { writeFile } from 'fs/promises';
import { join } from 'path';
import { setupTestDir } from '../helpers/test-utils';

describe('Inline rule disabling', () => {
  const { getTestDir } = setupTestDir();

  async function check(content: string) {
    const filePath = join(getTestDir(), 'CLAUDE.md');
    await writeFile(filePath, content);
    return new ClaudeMdValidator({
      path: filePath,
      config: { reportUnusedDisableDirectives: true },
    }).validate();
  }

  it.each(['````', '~~~~'])('keeps examples in %s from disabling a real import', async (fence) => {
    const result = await check(
      [
        fence + 'html',
        '<!-- claudelint-disable-file claude-md-import-missing -->',
        fence.slice(0, 3),
        '@example.md',
        fence + '  ',
        '@broken.md',
      ].join('\n')
    );
    expect(
      result.errors.filter((e) => e.ruleId === 'claude-md-import-missing').map((e) => e.line)
    ).toEqual([6]);
    expect(result.warnings.some((w) => w.message.includes('Unused disable'))).toBe(false);
  });

  it.each(
    [
      ['- Example', '', '    ```html', '    DIRECTIVE', '    ```', ''],
      ['- Outer', '  - Inner', '    ~~~~html', '    DIRECTIVE', '    ~~~~', ''],
      ['> ```html', '> DIRECTIVE', '> ```'],
      ['``DIRECTIVE``'],
      ['Use ``one `', 'DIRECTIVE', '` two`` to illustrate'],
      ['Use `one', 'DIRECTIVE', 'two` to illustrate'],
    ].map((lines) => [lines.join('\n')])
  )('treats %j as documentation', async (example) => {
    const result = await check(
      example.replace('DIRECTIVE', '<!-- claudelint-disable-file claude-md-import-missing -->') +
        '\n@broken.md'
    );
    expect(result.errors.map((e) => e.ruleId)).toContain('claude-md-import-missing');
  });

  it.each([
    ['<!-- claudelint-disable-file `claude-md-import-missing` -->\n@a.md', 2],
    ['<!-- claudelint-disable-next-line `typo` -->\n@a.md', 2],
    ['<!-- claudelint-disable `typo` -->\n@a.md', 2],
    ['@a.md <!-- claudelint-disable-line `typo` -->', 1],
    ['<!-- claudelint-dis`example`able-file -->\n@a.md', 2],
    ['<!-- claudelint-disable-file claude-md-`x`import-missing -->\n@a.md', 2],
    ['<!-- claudelint-disable-file ``rule ` name`` -->\n@a.md', 2],
  ] as [string, number][])(
    'does not construct a directive by removing code from %j',
    async (content, line) => {
      const result = await check(content);
      expect(
        result.errors.filter((e) => e.ruleId === 'claude-md-import-missing').map((e) => e.line)
      ).toEqual([line]);
      expect(result.warnings.some((w) => w.message.includes('Unused disable'))).toBe(false);
    }
  );

  it.each([1, 2, 3, 4])('handles a directive preceded by %i backslashes', async (count) => {
    const result = await check('\\'.repeat(count) + '<!-- claudelint-disable-file -->\n@a.md');
    expect(
      result.errors.filter((e) => e.ruleId === 'claude-md-import-missing').map((e) => e.line)
    ).toEqual(count % 2 ? [2] : []);
  });

  it('uses original positions for adjacent commented examples and directives', async () => {
    const result = await check(
      [
        '`<!-- claudelint-disable-file -->` <!-- claudelint-disable-next-line claude-md-import-missing -->',
        '@hidden.md',
        '@visible.md',
      ].join('\r\n')
    );
    expect(
      result.errors.filter((e) => e.ruleId === 'claude-md-import-missing').map((e) => e.line)
    ).toEqual([3]);
  });

  it('does not create an enable directive from an example inside a comment', async () => {
    const result = await check(
      [
        '<!-- claudelint-disable -->',
        '<!-- claudelint-enable `typo` -->',
        '@hidden.md',
        '<!-- claudelint-enable -->',
        '@visible.md',
      ].join('\n')
    );
    expect(
      result.errors.filter((e) => e.ruleId === 'claude-md-import-missing').map((e) => e.line)
    ).toEqual([5]);
  });

  it('respects a real directive between unmatched backticks in separate blocks', async () => {
    const result = await check(
      [
        '# Literal ` character',
        '<!-- claudelint-disable-next-line claude-md-import-missing -->',
        'Second ` character @suppressed.md',
        '@visible.md',
      ].join('\n')
    );
    expect(
      result.errors.filter((e) => e.ruleId === 'claude-md-import-missing').map((e) => e.line)
    ).toEqual([4]);
  });

  it('keeps the original start of a repeated disable until the next enable', async () => {
    const disable = '<!-- claudelint-disable claude-md-import-missing -->';
    const enable = '<!-- claudelint-enable claude-md-import-missing -->';
    const result = await check(
      [disable, '@first.md', disable, '@second.md', enable, '@third.md'].join('\n')
    );
    expect(
      result.errors.filter((e) => e.ruleId === 'claude-md-import-missing').map((e) => e.line)
    ).toEqual([6]);
  });

  it.each(['', '\n'])('reports an unused final directive with ending %j', async (ending) => {
    const result = await check(
      '# Heading\n<!-- claudelint-disable-next-line claude-md-import-missing -->' + ending
    );
    expect(result.warnings).toContainEqual(
      expect.objectContaining({
        line: 2,
        message: expect.stringContaining('Unused disable directive'),
      })
    );
  });

  describe('claudelint-disable-file', () => {
    it('should disable rule for entire file', async () => {
      const body = '# Large File\n\n' + 'x'.repeat(DEFAULT_MAX_SIZE + 1);
      const control = await check(body);
      expect(control.warnings.map((w) => w.ruleId)).toContain('claude-md-size');
      const result = await check('<!-- claudelint-disable-file claude-md-size -->\n' + body);
      expect(result.warnings).toHaveLength(0);
    });
  });

  describe('claudelint-disable-next-line', () => {
    it('should disable rule for next line only', async () => {
      const filePath = join(getTestDir(), 'CLAUDE.md');
      const content = `# Test

<!-- claudelint-disable-next-line claude-md-import-missing -->
Import: @nonexistent.md

Content here.`;
      await writeFile(filePath, content);

      const validator = new ClaudeMdValidator({ path: filePath });
      const result = await validator.validate();

      // Should not error for missing import since it's disabled
      expect(result.errors.length).toBe(0);
    });
  });

  describe('claudelint-disable-line', () => {
    it('should disable rule for current line', async () => {
      const filePath = join(getTestDir(), 'CLAUDE.md');
      const content = `# Test

Import: @nonexistent.md <!-- claudelint-disable-line claude-md-import-missing -->

Content here.`;
      await writeFile(filePath, content);

      const validator = new ClaudeMdValidator({ path: filePath });
      const result = await validator.validate();

      // Should not error for missing import since it's disabled
      expect(result.errors.length).toBe(0);
    });
  });

  describe('claudelint-disable and claudelint-enable', () => {
    it('should disable rule for range', async () => {
      const filePath = join(getTestDir(), 'CLAUDE.md');
      const content = `# Test

<!-- claudelint-disable claude-md-import-missing -->
Import: @nonexistent1.md
Import: @nonexistent2.md
<!-- claudelint-enable claude-md-import-missing -->

Import: @nonexistent3.md

Content here.`;
      await writeFile(filePath, content);

      const validator = new ClaudeMdValidator({ path: filePath });
      const result = await validator.validate();

      // Should only error for the third import (outside disabled range)
      expect(result.errors.length).toBe(1);
      expect(result.errors[0].message).toContain('nonexistent3.md');
    });
  });
});
