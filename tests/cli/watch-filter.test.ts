import { getTriggeredValidators, isWatchedFile } from '../../src/cli/commands/watch';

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

describe('getTriggeredValidators', () => {
  // A classifier's prompt.md decides whether def.yml needs a prompt key
  it('revalidates approvals when a classifier prompt changes', () => {
    expect(getTriggeredValidators('.claude/classifiers/change_risk/prompt.md')).toContain(
      'approvals'
    );
  });
});
