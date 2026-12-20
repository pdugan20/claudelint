import { execFileSync } from 'child_process';
import {
  symlinkSync,
  chmodSync,
  existsSync,
  mkdirSync,
  readFileSync,
  unlinkSync,
  writeFileSync,
} from 'fs';
import { join } from 'path';
import { ClaudeLint } from '../../src/api/claudelint';
import { Fixer } from '../../src/utils/rules/fixer';
import { SkillsValidator } from '../../src/validators/skills';
import { setupTestDir } from '../helpers/test-utils';

describe('skill autofix', () => {
  const { getTestDir } = setupTestDir();
  const config = {
    rules: {
      'skill-missing-shebang': 'warn',
      'skill-shell-script-no-error-handling': 'warn',
      'skill-name-directory-mismatch': 'error',
      'skill-reference-not-linked': 'warn',
      'skill-referenced-file-not-found': 'error',
    },
  } as const;
  const source =
    '---\nname: deploy-app\ndescription: Deploys the application\n---\n\n# Deployment\n';
  let skill: string;
  let script: string;
  let api: ClaudeLint;

  beforeEach(() => {
    const dir = join(getTestDir(), 'skills/deploy-app');
    mkdirSync(join(dir, 'scripts'), { recursive: true });
    skill = join(dir, 'SKILL.md');
    script = join(dir, 'scripts/run.sh');
    writeFileSync(skill, source);
    api = new ClaudeLint({ cwd: getTestDir(), config, fix: true });
  });

  async function collect() {
    const result = await new SkillsValidator({ path: getTestDir(), config }).validate();
    return [...result.errors, ...result.warnings].flatMap((issue) =>
      issue.autoFix ? [issue.autoFix] : []
    );
  }

  async function prepare() {
    const fixer = new Fixer();
    for (const edit of await collect()) fixer.registerFix(edit);
    expect(fixer.getFixCount()).toBeGreaterThan(0);
    return fixer;
  }

  it('produces a separate fix when a caller explicitly selects the script', async () => {
    writeFileSync(script, 'echo hello\n');
    const results = await api.lintFiles(['skills/*/SKILL.md', 'skills/*/scripts/*.sh']);
    const result = results.find((file) => file.filePath === script);
    expect(result?.output).toBe('#!/usr/bin/env bash\nset -euo pipefail\necho hello\n');
    await ClaudeLint.outputFixes(results);
    expect(readFileSync(script, 'utf8')).toBe(result?.output);
    expect(readFileSync(skill, 'utf8')).toBe(source);
  });

  it('keeps sibling shell edits out of both file and text results', async () => {
    writeFileSync(script, 'echo hello\n');
    const files = await api.lintFiles(['skills/*/SKILL.md']);
    const text = await api.lintText(source, { filePath: skill });
    await ClaudeLint.outputFixes(files);
    expect(readFileSync(skill, 'utf8')).toBe(source);
    expect(readFileSync(script, 'utf8')).toBe('echo hello\n');
    for (const result of [...files, ...text]) {
      expect(result.output).toBeUndefined();
      expect(result.messages.map((m) => m.ruleId)).not.toContain('skill-missing-shebang');
    }
  });

  it.each(['echo hello\n', ''])('applies both shell edits in order to %j', async (content) => {
    writeFileSync(script, content, { mode: 0o755 });
    const fixer = await prepare();
    expect(fixer.applyFixes()).toMatchObject({
      fixesApplied: 2,
      modifiedFiles: [script],
      failedFixes: [],
    });
    expect(readFileSync(script, 'utf8')).toBe('#!/usr/bin/env bash\nset -euo pipefail\n' + content);
    expect(readFileSync(skill, 'utf8')).toBe(source);
    expect(await collect()).toEqual([]);
    fixer.clear();
    expect(fixer.getFileCount()).toBe(0);
  });

  it.each(['#!/bin/bash', '#!/bin/bash\r\necho hi\r\n', '#!/bin/bash\necho hi\n'])(
    'adds error handling below the shebang in %j',
    async (content) => {
      writeFileSync(script, content);
      const fixer = await prepare();
      expect(fixer.applyFixes().fixesApplied).toBe(1);
      const rest = content.includes('\n') ? content.slice(content.indexOf('\n') + 1) : '';
      expect(readFileSync(script, 'utf8')).toBe('#!/bin/bash\nset -euo pipefail\n' + rest);
    }
  );

  it.each(['"old-name"', "'old-name'", 'old-name'])(
    'targets the top-level YAML scalar %s',
    async (scalar) => {
      const input =
        '---\r\n# name: old-name\r\nmetadata:\r\n  name: old-name\r\nname:  ' +
        scalar +
        '  # preserve\r\ndescription: Deployment instructions\r\n---\r\nExample name: old-name\r\n';
      writeFileSync(skill, input);
      const fixer = await prepare();
      expect(fixer.applyFixes().fixesApplied).toBe(1);
      expect(readFileSync(skill, 'utf8')).toBe(
        input.replace('name:  ' + scalar, 'name:  ' + scalar.replace('old-name', 'deploy-app'))
      );
      expect(await collect()).toEqual([]);
    }
  );

  it('generates executable shell control lines on CRLF inputs', async () => {
    writeFileSync(script, '# comment\r\n', { mode: 0o755 });
    const fixer = await prepare();
    expect(fixer.applyFixes().fixesApplied).toBe(2);
    expect(readFileSync(script, 'utf8')).toBe(
      '#!/usr/bin/env bash\nset -euo pipefail\n# comment\r\n'
    );
    if (process.platform !== 'win32') {
      execFileSync(script);
      execFileSync('bash', [script]);
    }
  });

  it('edits a YAML scalar even when the key is quoted and the value contains escapes', async () => {
    writeFileSync(skill, source.replace('name: deploy-app', '"name": "old\\x2dname"'));
    const fixer = await prepare();
    expect(fixer.applyFixes().fixesApplied).toBe(1);
    expect(readFileSync(skill, 'utf8')).toBe(
      source.replace('name: deploy-app', '"name": "deploy-app"')
    );
  });

  it('deduplicates identical writes through aliases and rejects conflicts before writing', async () => {
    const alias = join(getTestDir(), 'alias.md');
    symlinkSync(skill, alias);
    writeFileSync(skill, source.replace('deploy-app', 'old-name'));
    const [file] = await api.lintFiles([skill]);
    const same = { ...file, filePath: alias };
    await expect(
      ClaudeLint.outputFixes([file, { ...same, output: 'conflicting' }])
    ).rejects.toThrow(/conflict/i);
    expect(readFileSync(skill, 'utf8')).toBe(file.source);
    await ClaudeLint.outputFixes([file, same]);
    expect(readFileSync(alias, 'utf8')).toBe(source);
  });

  it('reports invalid metadata against the explicitly selected YAML file', async () => {
    mkdirSync(join(getTestDir(), 'skills/deploy-app/agents'));
    const yaml = join(getTestDir(), 'skills/deploy-app/agents/openai.yaml');
    writeFileSync(yaml, 'interface: [broken');
    const results = await api.lintFiles([skill, yaml]);
    expect(results.find((item) => item.filePath === yaml)?.messages.map((m) => m.ruleId)).toContain(
      'skill-openai-yaml-invalid'
    );
    expect(
      results.find((item) => item.filePath === skill)?.messages.map((m) => m.ruleId)
    ).not.toContain('skill-openai-yaml-invalid');
  });

  it('escapes Markdown label delimiters and detects a subsequently removed file', async () => {
    const file = join(getTestDir(), 'skills/deploy-app/references/guide].md');
    mkdirSync(join(getTestDir(), 'skills/deploy-app/references'));
    writeFileSync(file, '# Guide\n');
    writeFileSync(skill, source + 'See `references/guide].md`.\n');
    const fixer = await prepare();
    expect(fixer.applyFixes().fixesApplied).toBe(1);
    expect(readFileSync(skill, 'utf8')).toContain(
      '[references/guide\\].md](./references/guide%5D.md)'
    );
    unlinkSync(file);
    const [result] = await api.lintFiles([skill]);
    expect(result.messages.map((m) => m.ruleId)).toContain('skill-referenced-file-not-found');
  });

  it('does not edit body examples when YAML cannot be replaced safely', async () => {
    writeFileSync(
      skill,
      source.replace('deploy-app', '>-\n  old-name') + 'Example name: old-name\n'
    );
    const [result] = await api.lintFiles([skill]);
    expect(result.messages.map((m) => m.ruleId)).toContain('skill-name-directory-mismatch');
    expect(result.output).toBeUndefined();
  });

  it('links references in the original source and can resolve the encoded paths on recheck', async () => {
    const path = 'references/start here (a)#100%.md';
    mkdirSync(join(getTestDir(), 'skills/deploy-app/references'));
    writeFileSync(join(getTestDir(), 'skills/deploy-app', path), '# Example\n');
    writeFileSync(skill, source + 'See `' + path + '` and `' + path + '`.\n');
    const fixer = await prepare();
    expect(fixer.applyFixes().fixesApplied).toBe(2);
    const link = '[' + path + '](./references/start%20here%20%28a%29%23100%25.md)';
    expect(readFileSync(skill, 'utf8')).toBe(source + 'See ' + link + ' and ' + link + '.\n');
    const [result] = await api.lintFiles([skill]);
    expect(result.messages.map((m) => m.ruleId)).not.toContain('skill-referenced-file-not-found');
    expect(result.output).toBeUndefined();
  });

  it('splices a real edit once, reporting duplicates and out-of-bounds ranges', async () => {
    writeFileSync(skill, source.replace('deploy-app', 'old-name'));
    const [edit] = await collect();
    const fixer = new Fixer();
    fixer.registerFix(edit);
    fixer.registerFix(edit);
    fixer.registerFix({ ...edit, range: [source.length, source.length + 10] });
    const result = fixer.applyFixes();
    expect(result.fixesApplied).toBe(1);
    expect(result.failedFixes).toHaveLength(2);
    expect(readFileSync(skill, 'utf8')).toBe(source);
  });

  it('rejects edits made after validation in both writers', async () => {
    writeFileSync(skill, source.replace('deploy-app', 'old-name'));
    const fixer = await prepare();
    const files = await api.lintFiles([skill]);
    expect(files[0].output).toBe(source);
    const changed = '# New content\n';
    writeFileSync(skill, changed);
    await expect(ClaudeLint.outputFixes(files)).rejects.toThrow(/changed/);
    const result = fixer.applyFixes();
    expect(result.failedFixes[0].error).toMatch(/changed/);
    expect(result.fixesApplied).toBe(0);
    expect(readFileSync(skill, 'utf8')).toBe(changed);
  });

  it('does not recreate a script removed after validation', async () => {
    writeFileSync(script, 'echo ok\n');
    const fixer = await prepare();
    unlinkSync(script);
    expect(fixer.applyFixes().failedFixes).toHaveLength(2);
    expect(existsSync(script)).toBe(false);
  });

  it('excludes failed writes from the count, paths and diff', async () => {
    writeFileSync(script, 'echo ok\n');
    const fixer = await prepare();
    chmodSync(script, 0o444);
    try {
      const result = fixer.applyFixes();
      expect(result.failedFixes).toHaveLength(2);
      expect(result).toMatchObject({ fixesApplied: 0, filesFixed: 0, modifiedFiles: [], diff: '' });
      expect(readFileSync(script, 'utf8')).toBe('echo ok\n');
    } finally {
      chmodSync(script, 0o644);
    }
  });
});
