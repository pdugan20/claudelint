import { execFileSync } from 'child_process';
import { realpathSync, mkdirSync, writeFileSync, rmSync } from 'fs';
import { join } from 'path';
import { getChangedFiles, getFilesSince } from '../../src/cli/utils/git-diff';
import { setupTestDir } from '../helpers/test-utils';

describe('Git file selection', () => {
  const { getTestDir } = setupTestDir();
  let root: string;
  function git(...args: string[]) {
    return execFileSync('git', args, { cwd: root, encoding: 'utf8', stdio: 'pipe' }).trim();
  }
  beforeEach(() => {
    root = realpathSync(getTestDir());
    const env = { ...process.env };
    for (const key of Object.keys(env)) if (key.startsWith('GIT_')) delete env[key];
    vi.spyOn(process, 'env', 'get').mockReturnValue(env);
    mkdirSync(join(root, 'subdir'));
    vi.spyOn(process, 'cwd').mockReturnValue(join(root, 'subdir'));
  });
  afterEach(() => {
    vi.restoreAllMocks();
  });

  function initializeRepository() {
    git('init', '-q');
    git('config', 'user.name', 'Test');
    git('config', 'user.email', 'test@example.com');
  }

  it('selects staged and untracked paths from a subdirectory without a first commit', () => {
    initializeRepository();
    const staged = join(root, 'subdir/staged.md');
    const other = join(root, 'untracked.md');
    writeFileSync(staged, 'staged');
    git('add', '-A');
    writeFileSync(other, 'new');
    expect(getChangedFiles()?.sort()).toEqual([staged, other].sort());
    expect(() => getFilesSince('HEAD')).toThrow(/no HEAD commit/);
  });

  it('keeps absolute filenames intact and excludes deletions from both modes', () => {
    initializeRepository();
    const moved = join(
      root,
      process.platform === 'win32' ? 'café special.md' : 'café "special"\nname.md'
    );
    const gone = join(root, 'gone.md');
    writeFileSync(moved, 'initial');
    writeFileSync(gone, 'removed');
    git('add', '-A');
    git('commit', '-qm', 'initial');
    const base = git('rev-parse', 'HEAD');
    writeFileSync(moved, 'edited');
    rmSync(gone);
    expect(getChangedFiles()).toEqual([moved]);
    git('commit', '-qam', 'edited');
    expect(getChangedFiles()).toEqual([]);
    expect(getFilesSince(base)).toEqual([moved]);
    expect(() => getFilesSince('--not-a-revision')).toThrow(/Invalid Git revision/);
  });

  it('distinguishes an ordinary non-repository from Git not being installed', () => {
    expect(getChangedFiles()).toBeNull();
    expect(getFilesSince('HEAD')).toBeNull();
    process.env.PATH = join(root, 'no-executables');
    expect(() => getChangedFiles()).toThrow('Git is required');
  });
});
