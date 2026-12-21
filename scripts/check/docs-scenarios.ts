/**
 * Exercise selected walkthroughs in disposable projects. Read examples as data.
 * Only run fixed argument lists against this build of claudelint.
 */
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { parseDocument, DomUtils } from 'htmlparser2';
import { examples } from './markdown-examples';
import { log } from '../util/logger';

const config = '.claudelintrc.json';
const settings = '.claude/settings.json';
const start = examples('website/guide/getting-started.md');
const read = (file: string) => readFileSync(file, 'utf8');
const instruction = '# Project\n';
const oversized = instruction + 'x'.repeat(34000);

function project(name: string, verify: (project: ReturnType<typeof fixture>) => void) {
  const root = mkdtempSync(join(tmpdir(), 'claudelint-' + name + '-'));
  try {
    verify(fixture(root));
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
}

function fixture(root: string) {
  const file = (path: string) => join(root, path);
  function write(path: string, code: string) {
    mkdirSync(dirname(file(path)), { recursive: true });
    writeFileSync(file(path), code);
  }
  function run(expected: number, ...args: string[]) {
    const result = spawnSync(process.execPath, [resolve('bin/claudelint'), ...args], {
      cwd: root,
      timeout: 10000,
      encoding: 'utf8',
      env: { ...process.env, NO_COLOR: '1', NO_UPDATE_NOTIFIER: '1', CI: 'true' },
    });
    if (result.error) throw result.error;
    assert.equal(
      result.status,
      expected,
      `${args.join(' ')} expected exit ${expected}, got ${result.status}\n${result.stdout}\n${result.stderr}`
    );
    return result;
  }
  return { file, write, run };
}

export function checkScenarios(): void {
  const both = examples('website/guide/configuration.md').find(
    (block) =>
      block.language === 'json' &&
      block.code.includes('"targets"') &&
      block.code.includes('"codex"')
  );
  assert.ok(both, 'Missing the configuration example for both targets');
  const targetConfig = both.code;

  project('empty', ({ run, file }) => {
    const result = run(0, 'check-all', '--no-cache');
    assert.match(result.stderr, /Checked 0 files/);
    assert.equal(existsSync(file(config)), false);
    assert.equal(existsSync(file('.claudelint-cache')), false);
    run(2, 'check-all', '--unknown-option');
  });

  project('nested', ({ write, file, run }) => {
    write('packages/web/AGENTS.md', oversized);
    run(0, 'init', '--yes');
    assert.equal(JSON.parse(read(file(config))).extends, 'claudelint:recommended');
    assert.deepEqual(JSON.parse(run(0, 'print-config', '--format', 'json').stdout).targets, [
      'claude-code',
    ]);
    assert.equal(existsSync(file(settings)), false);
    write(config, targetConfig);
    assert.match(run(0, 'print-config', '--format', 'table').stderr, /claude-code, codex/);
    assert.match(run(0, 'check-all', '--no-cache').stdout, /claude-md-codex-size/);
    write(config, '{"targets":["unknown"]}');
    run(2, 'check-all');
  });

  project('configured', ({ write, file, run }) => {
    const hook = { hooks: [{ type: 'command', command: 'echo existing' }] };
    const previous = { model: 'sonnet', hooks: { SessionStart: [hook] } };
    write(settings, JSON.stringify(previous));
    write('package.json', '{"name":"example","scripts":{"lint":"existing"}}');
    run(0, 'init', '--yes', '--preset', 'strict');
    assert.equal(JSON.parse(read(file(config))).extends, 'claudelint:strict');
    assert.deepEqual(JSON.parse(read(file(settings))), previous);
    write('.claudelintignore', 'fixtures/\n');
    const preserve = [config, '.claudelintignore', 'package.json'];
    const before = preserve.map((path) => read(file(path)));
    run(0, 'init', '--yes', '--hooks');
    assert.deepEqual(
      preserve.map((path) => read(file(path))),
      before
    );
    const example = examples('website/integrations/hooks.md').find(
      (block) => block.language === 'json'
    )!;
    const added = JSON.parse(example.code).hooks.SessionStart;
    assert.deepEqual(JSON.parse(read(file(settings))), {
      ...previous,
      hooks: { SessionStart: [hook, ...added] },
    });

    // Use fixed arguments, never shell input from the guide. The same local
    // module must load on an ordinary run and remain absent at startup.
    const args = ['check-all', '--no-custom-rules', '--format', 'compact'];
    const marker = file('rule-loaded.txt');
    write(
      '.claudelint/rules/example.ts',
      `import { writeFileSync } from 'node:fs';
      writeFileSync('rule-loaded.txt', 'loaded');
      export const rule = {
        meta: { id:'example-rule', name:'Example', description:'Check a project file',
          category:'CLAUDE.md', severity:'warn', fixable:false, deprecated:false },
        validate() {}
      };`
    );
    write('CLAUDE.md', instruction + '@missing.md\n');
    run(1, 'check-all', '--no-cache');
    assert.equal(read(marker), 'loaded');
    rmSync(marker);
    const startup = run(1, ...args);
    assert.equal(existsSync(marker), false);
    assert.match(startup.stdout, /claude-md-import-missing/);
    assert.equal(existsSync(file('.claudelint-cache')), false);
    assert.equal(added[0].hooks[0].command, `npx --no claudelint ${args.join(' ')}`);

    write(config, '{"rules":{"my-project-rule":"warn"}}');
    const invalid = run(2, ...args);
    assert.equal(existsSync(marker), false);
    assert.match(invalid.stderr, /--no-custom-rules/);
  });

  project('homepage', ({ write, run }) => {
    write(
      config,
      '{"extends":"claudelint:recommended","rules":{"skill-body-missing-usage-section":"warn","skill-description-missing-trigger":"warn"}}'
    );
    write('CLAUDE.md', '# Project\n\nUse `npm run format`.\n');
    write('package.json', '{"name":"my-project","scripts":{"test":"jest"}}');
    write(
      '.claude/skills/deploy/SKILL.md',
      '---\nname: deploy\ndescription: Deploy the current branch to the staging environment.\n---\n\n# Deploy to staging\n\n## Usage\n\nDeploy the current branch to the staging environment.\n'
    );
    write(
      '.claude/skills/test-runner/SKILL.md',
      '---\nname: test-runner\ndescription: Run tests. Use when testing changes to the application.\n---\n\n# Test the current branch\n\nRun the tests with `npm test` and report any failures.\n'
    );
    write(
      '.claude/agents/deploy-agent.md',
      '---\nname: deploy-agent\ndescription: Deploy the current branch to staging. Use when deploying a staging build.\nskills: [run-tests]\n---\n\nYou are responsible for deploying the current branch to staging. Check the build and report the deployment status before you finish.\n'
    );

    const { stdout, stderr } = run(1, 'check-all', '--verbose');
    const { children } = parseDocument(read('website/.vitepress/dist/index.html'));
    const normalize = (s: string) => s.replace(/\d+ms/g, 'Nms').replace(/\s+/g, ' ').trim();
    const lines = (s: string) => s.split(/\r?\n/).map(normalize).filter(Boolean);
    const displayed = DomUtils.findAll(
      (element) => element.attribs.class?.split(/\s+/).includes('terminal-line') ?? false,
      children
    )
      .map((line) => normalize(DomUtils.textContent(line)))
      .filter(Boolean);
    const transcript = examples('website/.vitepress/dist/index.md').find(
      (block) => block.language === 'text' && block.code.includes('skill-overly-generic-name')
    );
    assert.ok(transcript, 'The exported homepage has no CLI report');
    assert.deepEqual(displayed, lines(transcript.code));

    // The CLI writes findings to stdout, interleaved with headings on stderr.
    // Preserve order within each stream, excluding only the absolute config path.
    const findings = lines(stdout);
    const headings = lines(stderr).filter((line) => !line.startsWith('Using config file:'));
    for (const line of displayed) {
      if (line === headings[0]) headings.shift();
      else assert.equal(line, findings.shift());
    }
    assert.deepEqual([...headings, ...findings], []);

    write('docs/testing.md', '# Testing\nRun npm test.\n');
    write('CLAUDE.md', instruction + '@docs/testing.md\n');
    const fixed = run(0, 'validate-claude-md', '--verbose', '--explain');
    const passed = 'All checks passed!';
    assert.ok((fixed.stdout + fixed.stderr).includes(passed));
    assert.ok(read('website/.vitepress/theme/components/PromptDemo.vue').includes(passed));
  });

  project('mixed', ({ file, write, run }) => {
    write('CLAUDE.md', instruction + '@testing.md\n');
    write('AGENTS.md', oversized);
    run(0, 'init', '--yes');
    assert.deepEqual(JSON.parse(read(file(config))).targets, ['claude-code', 'codex']);
    const { stdout } = run(1, 'check-all');
    const findings = start.filter(
      (example) => example.language === 'text' && /\.md \(\d+ (error|warning)\)/.test(example.code)
    );
    assert.equal(findings.length, 1);
    assert.match(stdout, /claude-md-codex-size/);
    for (const block of findings) assert.ok(stdout.includes(block.code.trim()), block.code);
    const report = JSON.parse(run(1, 'check-all', '--format', 'json', '--no-cache').stdout);
    assert.equal(report.errorCount, 1);
    assert.equal(report.warningCount, 1);
    assert.equal(report.validators[0].errors[0].ruleId, 'claude-md-import-missing');
    assert.equal(report.validators[0].warnings[0].ruleId, 'claude-md-codex-size');
    write(config, '{"extends":"claudelint:recommended","targets":["codex"]}');
    const muted = run(0, 'validate-claude-md', '--rule', 'claude-md-codex-size:off');
    assert.doesNotMatch(muted.stdout, /claude-md-codex-size/);
    for (const command of ['check-all', 'validate-claude-md']) {
      run(command === 'check-all' ? 0 : 1, command);
      run(1, command, '--max-warnings', '0');
      run(0, command, '--max-warnings', '1');
    }
    write(
      config,
      '{"extends":"claudelint:recommended","targets":["codex"],"output":{"format":"json"}}'
    );
    assert.equal(JSON.parse(run(1, 'validate-claude-md').stdout).warningCount, 1);
  });

  project('fixed', ({ write, run }) => {
    write(config, targetConfig);
    write('CLAUDE.md', instruction + '@docs/testing.md\n');
    write('docs/testing.md', 'Use npm.\n');
    write('AGENTS.md', instruction);
    assert.match(run(0, 'check-all').stderr, /Checked 2 files.*No problems found/);
  });

  project('skills', ({ file, write, run }) => {
    const path = '.agents/skills/release-notes/SKILL.md';
    const skill =
      '---\nname: wrong-name\ndescription: Write release notes from the changelog.\n---\n\n# Release notes\n';
    write(path, skill);
    const preview = run(1, 'check-all', '--fix-dry-run', '--no-cache');
    const diff = examples('website/guide/auto-fix.md').find(
      (sample) => sample.language === 'diff'
    )!;
    assert.ok((preview.stdout + preview.stderr).includes(diff.code.trim()), diff.code);
    assert.equal(read(file(path)), skill);
    const example = examples('website/integrations/ci.md').find(
      (sample) => sample.language === 'json' && sample.code.includes('skill-body-too-long')
    )!;
    write(config, example.code);
    run(0, 'validate-config');
    for (const length of [550, 610]) {
      write(
        path,
        skill.replace('wrong-name', 'release-notes') + 'Write an entry.\n'.repeat(length)
      );
      const report = JSON.parse(run(0, 'check-all', '--format', 'json', '--no-cache').stdout);
      const warnings = report.validators.flatMap((v: { warnings: unknown[] }) => v.warnings);
      assert.equal(
        warnings.some((warning: { ruleId: string }) => warning.ruleId === 'skill-body-too-long'),
        length > 600
      );
    }
  });

  project('approvals', ({ write, run }) => {
    const samples = examples('website/rules/approvals/approvals-invalid-policy.md').filter(
      (sample) => sample.language === 'yaml'
    );
    assert.equal(samples.length, 2, 'Expected one invalid and one valid Approvals policy');
    write('.claude/approvals.yml', samples[0].code);
    assert.match(run(1, 'validate-approvals').stdout, /approvals-invalid-policy/);
    write('.claude/approvals.yml', samples[1].code);
    run(0, 'validate-approvals');
  });

  project('disables', ({ write, run }) => {
    const samples = examples('website/guide/inline-disables.md').filter(
      (block) => block.language === 'markdown'
    );
    assert.ok(samples.length);
    for (const { line, code } of samples) write(`example-${line}/CLAUDE.md`, code);
    const clean = run(0, 'check-all', '--no-cache');
    assert.match(clean.stderr, new RegExp(`Checked ${samples.length} files`));
    for (const { line, code } of samples) {
      write(`example-${line}/CLAUDE.md`, code.replace(/<!-- claudelint-.*?-->/g, ''));
    }
    const report = JSON.parse(run(1, 'check-all', '--no-cache', '--format', 'json').stdout);
    for (const { line } of samples) {
      assert.ok(
        report.validators[0].errors.some(
          (issue: { file: string; ruleId: string }) =>
            issue.file.endsWith(join(`example-${line}`, 'CLAUDE.md')) &&
            issue.ruleId === 'claude-md-import-missing'
        ),
        `Inline disable at line ${line} does not demonstrate a real finding`
      );
    }
  });
  log.info(
    'Verified setup, targets, exit codes, JSON output, fixes, Approvals and inline disables.'
  );
}
