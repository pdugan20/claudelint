import { mkdirSync, writeFileSync } from 'fs';
import { join } from 'path';
import { ClaudeLint } from '../../src/api/claudelint';
import { detectWorkspace } from '../../src/utils/workspace/detector';
import { setupTestDir } from '../helpers/test-utils';

describe('glob exclusions', () => {
  const { getTestDir } = setupTestDir();
  beforeEach(() => {
    for (const name of ['included', 'excluded']) {
      const path = join(getTestDir(), 'packages', name);
      mkdirSync(path, { recursive: true });
      writeFileSync(join(path, 'CLAUDE.md'), '# Hello\n');
    }
  });

  it('excludes a path from API discovery even if another glob matches it', async () => {
    const api = new ClaudeLint({ cwd: getTestDir(), ignore: false });
    const results = await api.lintFiles(['!packages/excluded/**', 'packages/*/CLAUDE.md']);
    expect(results.map((result) => result.filePath)).toEqual([
      join(getTestDir(), 'packages/included/CLAUDE.md'),
    ]);
  });

  it('excludes negated pnpm packages', async () => {
    writeFileSync(
      join(getTestDir(), 'pnpm-workspace.yaml'),
      "packages:\n  - 'packages/*'\n  - '!packages/excluded'\n"
    );
    const workspace = await detectWorkspace(getTestDir());
    expect(workspace?.packages).toEqual([join(getTestDir(), 'packages/included')]);
  });
});
