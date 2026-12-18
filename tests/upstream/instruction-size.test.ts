import { readFileSync } from 'fs';
import { join } from 'path';
import { DEFAULT_MAX_SIZE } from '../../src/rules/claude-md/claude-md-size';

/**
 * claude-md-size's default comes from Claude Code's memory docs. If a refresh of the
 * baseline changes the stated limit, this fails so the rule is updated with it.
 */
describe('instruction file size guidance', () => {
  const memory = readFileSync(join(__dirname, '../../docs-baseline/memory.md'), 'utf8');

  it("matches the per-file limit Claude Code's memory docs state for a 200K context window", () => {
    const stated = /\*\*200K context window\*\*:\s*([\d,]+) characters/.exec(memory);
    expect(stated).not.toBeNull();
    expect(Number(stated![1].replace(/,/g, ''))).toBe(DEFAULT_MAX_SIZE);
  });

  it('still documents that imports do not reduce context, which the rule tells users', () => {
    expect(memory).toMatch(/don't reduce its context cost/);
  });
});
