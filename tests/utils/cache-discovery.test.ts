/**
 * The cache reruns a validator when discovery finds a different set of files, such as a
 * skill or instruction file added after the result was cached.
 */

import { mkdtempSync, mkdirSync, rmSync, writeFileSync } from 'fs';
import { tmpdir } from 'os';
import { join } from 'path';
import { ValidationCache } from '../../src/utils/cache';
import { ClaudeLintConfig } from '../../src/utils/config/types';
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
  async function runCached(
    id: string,
    cache: ValidationCache,
    config?: ClaudeLintConfig
  ): Promise<string[]> {
    const validator = ValidatorRegistry.create(id, { config });
    const { result } = await new Reporter({ color: false }).runValidator(
      id,
      () => validator.validate(),
      cache,
      config,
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

  it.each(['mtime', 'content'] as const)(
    'refuses to cache a source edited during %s validation',
    async (strategy) => {
      writeSkill('notes', 'notes');
      const cache = new ValidationCache({ location: join(root, '.cache'), strategy });
      const validator = ValidatorRegistry.create('skills', {});
      const result = await new Reporter({ color: false }).runValidator(
        'skills',
        async () => {
          const previous = await validator.validate();
          writeSkill('notes', 'wrong-name');
          return previous;
        },
        cache,
        undefined,
        () => validator.discoverFiles()
      );
      expect(result.result.valid).toBe(true);
      expect(cache.get('skills')).toBeNull();
      expect(await runCached('skills', cache)).toContain('skill-name-directory-mismatch');
    }
  );

  it('refuses to cache a dependency that was missing during the check', async () => {
    writeFileSync(join(root, 'CLAUDE.md'), '@guide.md');
    const cache = new ValidationCache({ location: join(root, '.cache') });
    const validator = ValidatorRegistry.create('claude-md', {});
    const result = await new Reporter({ color: false }).runValidator(
      'claude-md',
      async () => {
        const previous = await validator.validate();
        writeFileSync(join(root, 'guide.md'), '# Present');
        return previous;
      },
      cache,
      undefined,
      () => validator.discoverFiles()
    );
    expect(result.result.errors.map((e) => e.ruleId)).toContain('claude-md-import-missing');
    expect(cache.get('claude-md')).toBeNull();
    expect(await runCached('claude-md', cache)).toEqual([]);
  });

  it('skips cache writes if a validator first declares a dependency in its result', async () => {
    const cache = new ValidationCache({ location: join(root, '.cache') });
    const file = join(root, 'CLAUDE.md');
    const dep = join(root, 'extra.md');
    writeFileSync(file, '@extra.md');
    writeFileSync(dep, 'ok');
    await new Reporter().runValidator(
      'late',
      async () => {
        writeFileSync(dep, '@missing.md');
        return {
          valid: true,
          errors: [],
          warnings: [],
          validatedFiles: [file],
          dependencies: [dep],
        };
      },
      cache,
      undefined,
      () => Promise.resolve([file])
    );
    expect(cache.get('late')).toBeNull();
  });

  it('does not cache a validation when discovery failed', async () => {
    writeSkill('notes', 'notes');
    const cache = new ValidationCache({ location: join(root, '.cache') });
    const validator = ValidatorRegistry.create('skills', {});
    await new Reporter({ color: false }).runValidator(
      'skills',
      () => validator.validate(),
      cache,
      undefined,
      async () => {
        throw new Error('Discovery failed');
      }
    );
    expect(cache.get('skills')).toBeNull();
  });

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

  it("checks a skill's agents/openai.yaml added after the result was cached", async () => {
    writeSkill('notes', 'notes');
    // The agents/ folder exists first, so only the new file changes.
    mkdirSync(join(root, '.claude', 'skills', 'notes', 'agents'));
    // skill-deep-nesting records every folder in the skill, which would hide the gap.
    const config: ClaudeLintConfig = { rules: { 'skill-deep-nesting': 'off' } };
    const cache = new ValidationCache({ location: join(root, '.cache') });
    expect(await runCached('skills', cache, config)).toEqual([]);

    writeFileSync(
      join(root, '.claude', 'skills', 'notes', 'agents', 'openai.yaml'),
      'policy:\n  allow_implicit_invocation: "no"\n'
    );

    expect(await runCached('skills', cache, config)).toContain('skill-openai-yaml-invalid');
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
