import { readFileSync } from 'fs';
import { resolve } from 'path';
import { Reporter } from '../../src/utils/reporting/reporting';

describe('GitHub Actions problem matcher', () => {
  const { problemMatcher } = JSON.parse(
    readFileSync('.github/claudelint-problem-matcher.json', 'utf8')
  );
  const [file, issue] = problemMatcher[0].pattern;
  const header = new RegExp(file.regexp);
  const row = new RegExp(issue.regexp);

  it('captures the actual stylish file header and each following diagnostic', () => {
    const path = 'test files/CLAUDE.md';
    const filename = resolve(path);
    const output = vi.spyOn(console, 'log').mockImplementation(() => {});
    try {
      new Reporter({ color: false }).report(
        {
          errors: [
            {
              file: filename,
              line: 2,
              message: 'Missing import: example.md',
              ruleId: 'claude-md-import-missing',
              severity: 'error',
            },
          ],
          warnings: [
            {
              file: filename,
              message: 'Large file',
              ruleId: 'claude-md-size',
              severity: 'warning',
            },
          ],
          valid: false,
        },
        'Test'
      );
      const lines = output.mock.calls.map(([line]) => line).filter(Boolean);
      expect(lines[0].match(header)?.[file.file]).toBe(path);
      expect(issue.loop).toBe(true);
      const findings = lines.slice(1).map((line) => {
        const match = row.exec(line);
        return [
          match?.[issue.line],
          match?.[issue.severity],
          match?.[issue.message],
          match?.[issue.code],
        ];
      });
      expect(findings).toEqual(
        expect.arrayContaining([
          ['2', 'error', 'Missing import: example.md', 'claude-md-import-missing'],
          ['0', 'warning', 'Large file', 'claude-md-size'],
        ])
      );
    } finally {
      output.mockRestore();
    }
  });

  it.each([
    'CLAUDE.md (1 error)',
    'AGENTS.md (1 warning)',
    '.agents/skills/test/SKILL.md (2 errors, 3 warnings)',
  ])('matches %s', (text) => {
    expect(header.test(text)).toBe(true);
  });

  it.each([
    '2 problems (1 error, 1 warning)',
    'claude-md (20ms)',
    '  ... and 3 more claude-md-size',
  ])('ignores %s', (text) => {
    expect(header.test(text)).toBe(false);
    expect(row.test(text)).toBe(false);
  });
});
