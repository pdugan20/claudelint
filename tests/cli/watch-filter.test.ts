import { isWatchedFile } from '../../src/cli/commands/watch';

describe('isWatchedFile', () => {
  it.each([
    'CLAUDE.md',
    '.claude/settings.json',
    '.claude/hooks/lint.sh',
    '.claude/approvals.yml',
    'services/billing/.claude/approvals.yaml',
    '.claude/classifiers/change_risk/def.yml',
  ])('watches %s', (file) => {
    expect(isWatchedFile(file)).toBe(true);
  });

  it.each(['pnpm-lock.yaml', '.github/workflows/ci.yml', 'src/index.ts'])('ignores %s', (file) => {
    expect(isWatchedFile(file)).toBe(false);
  });
});
