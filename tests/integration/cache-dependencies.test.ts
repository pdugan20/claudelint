/**
 * The cache reruns a validator when a file a rule depends on is created or deleted.
 */

import { mkdtempSync, mkdirSync, rmSync, writeFileSync } from 'fs';
import { tmpdir } from 'os';
import { join } from 'path';
import { ValidationCache } from '../../src/utils/cache';
import { SkillsValidator } from '../../src/validators/skills';

describe('cache invalidation for referenced files', () => {
  let root: string;
  let skillDir: string;

  beforeEach(() => {
    root = mkdtempSync(join(tmpdir(), 'claudelint-cache-deps-'));
    skillDir = join(root, '.claude', 'skills', 'notes');
    mkdirSync(skillDir, { recursive: true });
    writeFileSync(
      join(skillDir, 'SKILL.md'),
      '---\nname: notes\ndescription: Drafts release notes from merged pull requests\n---\n\n' +
        '# Notes\n\nSee [the guide](references/guide.md).\n'
    );
  });

  afterEach(() => {
    rmSync(root, { recursive: true, force: true });
  });

  async function runCached(cache: ValidationCache): Promise<string[]> {
    const cached = cache.get('skills');
    const result = cached ?? (await new SkillsValidator({ path: root }).validate());
    if (!cached) cache.set('skills', result);
    return result.errors.map((error) => error.ruleId ?? '');
  }

  it('reports a missing referenced file, then stops once the file is created', async () => {
    const cache = new ValidationCache({ location: join(root, '.cache') });
    expect(await runCached(cache)).toContain('skill-referenced-file-not-found');

    mkdirSync(join(skillDir, 'references'));
    writeFileSync(join(skillDir, 'references', 'guide.md'), '# Guide\n');

    expect(await runCached(cache)).not.toContain('skill-referenced-file-not-found');
  });

  it('reports a referenced file again once it is deleted', async () => {
    mkdirSync(join(skillDir, 'references'));
    writeFileSync(join(skillDir, 'references', 'guide.md'), '# Guide\n');
    const cache = new ValidationCache({ location: join(root, '.cache') });
    expect(await runCached(cache)).not.toContain('skill-referenced-file-not-found');

    rmSync(join(skillDir, 'references', 'guide.md'));

    expect(await runCached(cache)).toContain('skill-referenced-file-not-found');
  });

  it('checks a script added to the skill after the result was cached', async () => {
    const cache = new ValidationCache({ location: join(root, '.cache') });
    expect(await runCached(cache)).not.toContain('skill-dangerous-command');

    mkdirSync(join(skillDir, 'scripts'));
    writeFileSync(join(skillDir, 'scripts', 'clean.sh'), '#!/usr/bin/env bash\nrm -rf /\n');

    expect(await runCached(cache)).toContain('skill-dangerous-command');
  });
});
