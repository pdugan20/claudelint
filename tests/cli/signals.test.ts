import { spawn } from 'child_process';
import { mkdirSync, renameSync, writeFileSync } from 'fs';
import { basename, dirname, join } from 'path';
import { setTimeout as delay } from 'timers/promises';
import { setupTestDir } from '../helpers/test-utils';

const bin = join(__dirname, '../../bin/claudelint');
const summary = /All checks passed|\d+ errors?, \d+ warnings?/;
const projectRule = (body: string) => `exports.rule={
  meta:{id:'check-edit',name:'Check edit',description:'Wait for a test edit',category:'CLAUDE.md',severity:'error',fixable:false,deprecated:false},
  async validate(ctx){${body}}
};`;
const slow = projectRule(`
  if(ctx.fileContent.includes('SLOW')){
    console.error('checking old document');
    await new Promise(resolve=>setTimeout(resolve,550));
    console.error('finished old document');
    ctx.report({message:'Outdated issue'});
  }
  if(ctx.fileContent.includes('FRESH')) console.error('checking fresh document');
`);

function start(cwd: string, ...args: string[]) {
  const child = spawn(process.execPath, [bin, ...args], {
    cwd,
    env: { ...process.env, NO_UPDATE_NOTIFIER: '1', NO_COLOR: '1' },
  });
  let output = '';
  for (const stream of [child.stdout, child.stderr]) {
    stream.setEncoding('utf8');
    stream.on('data', (data: string) => {
      output += data;
    });
  }
  const closed = new Promise<{ code: number | null; signal: NodeJS.Signals | null }>(
    (resolve, reject) => {
      child.on('error', reject);
      child.on('close', (code, signal) => resolve({ code, signal }));
    }
  );
  return {
    async waitFor(pattern: RegExp, from = 0) {
      const end = Date.now() + 6000;
      while (!pattern.test(output.slice(from))) {
        if (Date.now() > end || child.exitCode !== null || child.signalCode)
          throw new Error('Waiting for ' + pattern.toString() + ' received ' + output);
        await delay(15);
      }
      return output.slice(from);
    },
    mark: () => output.length,
    async signal(signal: NodeJS.Signals) {
      expect(child.kill(signal)).toBe(true);
      const exit = await closed;
      return { ...exit, output };
    },
    async stop() {
      if (child.exitCode === null && !child.signalCode) child.kill('SIGKILL');
      await closed;
    },
  };
}

describe('running the CLI', () => {
  const { getTestDir } = setupTestDir();
  function write(path: string, content: string) {
    const file = join(getTestDir(), path);
    mkdirSync(dirname(file), { recursive: true });
    writeFileSync(file, content);
  }
  async function watch(run: (viewer: ReturnType<typeof start>) => Promise<void>) {
    const viewer = start(getTestDir(), 'watch', '--debounce', '30');
    try {
      await run(viewer);
    } finally {
      await viewer.stop();
    }
  }
  const rule = '.claudelint/rules/local.js';
  const edit = 'CLAUDE.md';

  it.each(['SIGINT', 'SIGTERM'] as const)(
    'handles %s while check-all is running',
    async (signal) => {
      write(edit, 'SLOW');
      write(rule, slow);
      const child = start(getTestDir(), 'check-all');
      try {
        await child.waitFor(/checking old document/);
        expect(await child.signal(signal)).toEqual({
          code: 130,
          signal: null,
          output: expect.stringContaining('Received ' + signal),
        });
      } finally {
        await child.stop();
      }
    },
    12000
  );

  it('observes an edit during startup and suppresses the stale first report', async () => {
    write(edit, 'SLOW');
    write(rule, slow);
    await watch(async (viewer) => {
      await viewer.waitFor(/checking old document/);
      write(edit, 'FRESH');
      const output = await viewer.waitFor(summary);
      expect(output).toContain('All checks passed');
      expect(output).not.toContain('Outdated issue');
      expect(output).toMatch(/finished old document[\s\S]*checking fresh document/);
      expect(await viewer.signal('SIGINT')).toMatchObject({ code: 0, signal: null });
    });
  }, 12000);

  it('finishes a slow validation before checking a newer edit and only publishes the new result', async () => {
    write(edit, '# Initial');
    write(rule, slow);
    await watch(async (viewer) => {
      await viewer.waitFor(/All checks passed/);
      const mark = viewer.mark();
      write(edit, 'SLOW');
      await viewer.waitFor(/checking old document/, mark);
      write(edit, 'FRESH');
      const output = await viewer.waitFor(summary, mark);
      expect(output).toMatch(/finished old document[\s\S]*checking fresh document/);
      expect(output).not.toContain('Outdated issue');
      expect(output).toContain('All checks passed');
      expect(await viewer.signal('SIGTERM')).toMatchObject({ code: 0, signal: null });
    });
  }, 12000);

  it('rechecks rule Markdown and its missing dependencies and recovers from invalid configuration', async () => {
    const doc = '.claude/rules/note.md';
    write(doc, '# Start');
    await watch(async (viewer) => {
      await viewer.waitFor(/All checks passed/);
      async function change(file: string, content: string, pattern: RegExp) {
        const mark = viewer.mark();
        write(file, content);
        return viewer.waitFor(pattern, mark);
      }
      expect(await change(doc, '@guide.txt', summary)).toContain('1 error');
      expect(await change('.claude/rules/guide.txt', '# Guide', summary)).toContain(
        'All checks passed'
      );
      expect(await change('.claude/rules/guide.txt', '@broken.md', summary)).toContain('1 error');
      expect(await change('.claudelintignore', doc, summary)).toContain('All checks passed');
      await change('.claudelintrc.json', '{', /Error loading config/);
      expect(await change('.claudelintrc.json', '{}', summary)).toContain('All checks passed');
      expect(await change('.claudelintignore', '', summary)).toContain('1 error');
    });
  }, 25000);

  it('keeps other findings visible after an unrelated edit and marks warnings as failures', async () => {
    write(edit, '# Project');
    write(
      '.claudelintrc.json',
      JSON.stringify({ rules: { 'claude-md-size': { severity: 'warn', options: { maxSize: 2 } } } })
    );
    const viewer = start(getTestDir(), 'watch', '--debounce', '30', '--warnings-as-errors');
    try {
      const first = await viewer.waitFor(summary);
      expect(first).toContain('Check failed');
      expect(first).toContain('1 warning');
      const mark = viewer.mark();
      write('.claude/settings.json', '{}');
      const second = await viewer.waitFor(summary, mark);
      expect(second).toContain('Check failed');
      expect(second).toContain('1 warning');
    } finally {
      await viewer.stop();
    }
  }, 15000);

  it('checks for an edit before the file watcher delivers its event', async () => {
    write(edit, 'WAIT');
    write(
      rule,
      projectRule(`
      if (ctx.fileContent.includes('WAIT')) {
        // Let the other validators finish, then edit synchronously in this turn.
        await new Promise(resolve=>setTimeout(resolve,200));
        require('node:fs').writeFileSync(ctx.filePath,'# Replaced');
        ctx.report({message:'Obsolete verdict'});
      }
    `)
    );
    await watch(async (viewer) => {
      const first = await viewer.waitFor(summary);
      expect(first).toContain('All checks passed');
      expect(first).not.toContain('Obsolete verdict');
    });
  }, 12000);

  it('rediscovers configuration added above the project during watch', async () => {
    write('package/CLAUDE.md', '# Instructions');
    const viewer = start(join(getTestDir(), 'package'), 'watch', '--debounce', '30');
    try {
      await viewer.waitFor(/All checks passed/);
      // Let initial filesystem subscriptions settle before editing the parent.
      const initial = viewer.mark();
      await delay(550);
      expect(viewer.mark()).toBe(initial);
      const mark = viewer.mark();
      write(
        '.claudelintrc.json',
        JSON.stringify({
          rules: { 'claude-md-size': { severity: 'error', options: { maxSize: 2 } } },
        })
      );
      expect(await viewer.waitFor(summary, mark)).toContain('1 error');
    } finally {
      await viewer.stop();
    }
  }, 15000);

  it('watches the selected config and its extended files outside the working directory', async () => {
    write('package/CLAUDE.md', '# Instructions');
    write('shared.json', JSON.stringify({ extends: './base.json' }));
    const invalid = JSON.stringify({
      rules: { 'claude-md-size': { severity: 'error', options: { maxSize: 2 } } },
    });
    write('base.json', '{}');
    const viewer = start(
      join(getTestDir(), 'package'),
      'watch',
      '--config',
      '../shared.json',
      '--debounce',
      '30'
    );
    try {
      await viewer.waitFor(/All checks passed/);
      let mark = viewer.mark();
      write('base.json', invalid);
      expect(await viewer.waitFor(summary, mark)).toContain('1 error');
      mark = viewer.mark();
      write('shared.json', '{}');
      expect(await viewer.waitFor(summary, mark)).toContain('All checks passed');
    } finally {
      await viewer.stop();
    }
  }, 20000);

  it('notices when a whole project rules directory moves away', async () => {
    write(rule, projectRule("ctx.report({message:'Rule still installed'});"));
    write(edit, '# Project');
    await watch(async (viewer) => {
      await viewer.waitFor(/1 error, 0 warnings/);
      const mark = viewer.mark();
      const dir = join(getTestDir(), '.claudelint');
      const moved = join(getTestDir(), '..', basename(getTestDir()) + '-moved');
      renameSync(dir, moved);
      try {
        expect(await viewer.waitFor(summary, mark)).toContain('All checks passed');
      } finally {
        renameSync(moved, dir);
      }
    });
  }, 15000);
  it.each([
    ['helper.cjs', '../../helper.cjs', 'module.exports = '],
    ['.claudelint/rules/helper.cjs', './helper.cjs', 'module.exports = '],
    ['helper.js', '../../helper.js', 'module.exports = '],
    ['helper.ts', '../../helper.ts', 'export const fail: boolean = '],
  ])(
    'reloads %s when only a local rule helper changes',
    async (filename, specifier, prefix) => {
      write(edit, '# Project');
      const setFailure = (value: boolean) => write(filename, prefix + String(value) + ';');
      setFailure(false);
      write(
        rule,
        'const ' +
          (filename.endsWith('.ts') ? '{fail}' : 'fail') +
          "=require('" +
          specifier +
          "');" +
          projectRule("if (fail)ctx.report({message:'Helper rejected'});")
      );
      await watch(async (viewer) => {
        await viewer.waitFor(/All checks passed/);
        let mark = viewer.mark();
        setFailure(true);
        expect(await viewer.waitFor(summary, mark)).toContain('1 error');
        mark = viewer.mark();
        setFailure(false);
        expect(await viewer.waitFor(summary, mark)).toContain('All checks passed');
      });
    },
    20000
  );

  it.each(['js', 'ts'])(
    'reloads an edited %s rule with the same ID',
    async (extension) => {
      const file = '.claudelint/rules/check.' + extension;
      write(file, projectRule(''));
      write(edit, '# Project');
      await watch(async (viewer) => {
        await viewer.waitFor(/All checks passed/);
        let mark = viewer.mark();
        write(file, projectRule("ctx.report({message:'Local issue'});"));
        expect(await viewer.waitFor(summary, mark)).toContain('1 error');
        mark = viewer.mark();
        write(file, projectRule(''));
        expect(await viewer.waitFor(summary, mark)).toContain('All checks passed');
      });
    },
    17000
  );
});
