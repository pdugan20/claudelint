/**
 * The cache reruns a validator when discovery finds a different set of files, such as a
 * skill or instruction file added after the result was cached.
 */

import { mkdtempSync, mkdirSync, rmSync, writeFileSync } from 'fs';
import { tmpdir } from 'os';
import { join } from 'path';
import { ValidationCache } from '../../src/utils/cache';
import { Reporter } from '../../src/utils/reporting/reporting';
import { ValidatorRegistry } from '../../src/utils/validators/factory';
import '../../src/validators';

describe('cache invalidation for added files', () => {
  let root: string;
  let originalCwd: string;

  beforeEach(() => {
    root = mkdtempSync(join(tmpdir(), 'claudelint-cache-discovery-'));
    originalCwd = process.cwd();
    process.chdir(root);
  });

  afterEach(() => {
    process.chdir(originalCwd);
    rmSync(root, { recursive: true, force: true });
  });

  /** Run one validator the way check-all does, through the cache. */
  async function runCached(id: string, cache: ValidationCache): Promise<string[]> {
    const validator = ValidatorRegistry.create(id, {});
    const { result } = await new Reporter({ color: false }).runValidator(
      id,
      () => validator.validate(),
      cache,
      undefined,
      () => validator.discoverFiles()
    );
    return result.errors.map((error) => error.ruleId ?? error.message);
  }

  function writeSkill(name: string, frontmatterName: string): void {
    mkdirSync(join(root, '.claude', 'skills', name), { recursive: true });
    writeFileSync(
      join(root, '.claude', 'skills', name, 'SKILL.md'),
      `---\nname: ${frontmatterName}\ndescription: Drafts release notes from merged pull requests\n---\n\n# Notes\n`
    );
  }

  it('checks a skill added after the result was cached', async () => {
    writeSkill('notes', 'notes');
    const cache = new ValidationCache({ location: join(root, '.cache') });
    expect(await runCached('skills', cache)).toEqual([]);

    writeSkill('drafts', 'wrong-name');

    expect(await runCached('skills', cache)).toContain('skill-name-directory-mismatch');
  });

  it('checks an instruction file added after the result was cached', async () => {
    writeFileSync(join(root, 'CLAUDE.md'), '# Project\n\nInstructions.\n');
    const cache = new ValidationCache({ location: join(root, '.cache') });
    expect(await runCached('claude-md', cache)).toEqual([]);

    mkdirSync(join(root, 'packages', 'api'), { recursive: true });
    writeFileSync(join(root, 'packages', 'api', 'CLAUDE.md'), '# API\n\nSee @docs/missing.md\n');

    expect(await runCached('claude-md', cache)).toContain('claude-md-import-missing');
  });

  it('still uses the cached result when nothing changed', async () => {
    writeSkill('notes', 'notes');
    const cache = new ValidationCache({ location: join(root, '.cache') });
    await runCached('skills', cache);

    const validator = ValidatorRegistry.create('skills', {});
    const discoveredFiles = await validator.discoverFiles();
    expect(cache.get('skills', undefined, { discoveredFiles })).not.toBeNull();
  });
});
