import { readFileSync, writeFileSync } from 'fs';
import { join } from 'path';
import { formatPrettier } from '../../src/cli/utils/formatters/prettier';
import { fixMarkdownlint } from '../../src/cli/utils/formatters/markdownlint';
import { setupTestDir } from '../helpers/test-utils';

const mockFormat = vi.hoisted(() => vi.fn());
vi.mock('prettier', () => ({
  resolveConfig: () => ({}),
  format: (...args: unknown[]) => mockFormat(...args),
}));
vi.mock('markdownlint/sync', () => ({
  lint: ({ strings }: { strings?: Record<string, string> }) =>
    strings ? { [Object.keys(strings)[0]]: [{ fixInfo: {} }] } : {},
}));
vi.mock('markdownlint', () => ({
  applyFixes: (...args: unknown[]) => mockFormat(...args),
}));

describe('concurrent edits while formatting', () => {
  const { getTestDir } = setupTestDir();
  let file: string;

  beforeEach(() => {
    file = join(getTestDir(), 'CLAUDE.md');
    writeFileSync(file, 'original');
    mockFormat.mockImplementation(() => {
      writeFileSync(file, 'editor version');
      return 'formatted';
    });
  });

  it('reports a Prettier conflict and leaves the newer version in place', async () => {
    expect(await formatPrettier([file])).toMatchObject({
      passed: false,
      errors: [file],
      formatted: [],
    });
    expect(readFileSync(file, 'utf8')).toBe('editor version');
  });

  it('reports a Markdownlint conflict and leaves the newer version in place', async () => {
    const result = await fixMarkdownlint([file]);
    expect(result).toMatchObject({ passed: false, filesWithErrors: [file], filesFixed: [] });
    expect(result.errors[file][0]).toMatch(/changed/);
    expect(readFileSync(file, 'utf8')).toBe('editor version');
  });
});
