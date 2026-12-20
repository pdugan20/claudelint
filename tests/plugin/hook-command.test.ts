import { execFileSync, spawnSync } from 'child_process';
import { mkdtempSync, mkdirSync, readFileSync, realpathSync, rmSync, writeFileSync } from 'fs';
import { tmpdir } from 'os';
import { join } from 'path';

describe('SessionStart hook command', () => {
  describe('installed package selection', () => {
    let root: string;
    const scripts = join(__dirname, '../../.claude-plugin/scripts');
    const local = () => join(root, 'node_modules', 'claude-code-lint');
    const globalPkg = () =>
      join(
        root,
        'prefix',
        process.platform === 'win32' ? '' : 'lib',
        'node_modules',
        'claude-code-lint'
      );

    function install(dir: string, version: string) {
      mkdirSync(join(dir, 'bin'), { recursive: true });
      writeFileSync(
        join(dir, 'package.json'),
        JSON.stringify({
          name: 'claude-code-lint',
          version,
          bin: { claudelint: 'bin/claudelint' },
        })
      );
      // Discovery reads metadata only. No generated command shortcut is required.
      writeFileSync(join(dir, 'bin/claudelint'), "throw Error('Discovery ran the CLI')");
    }

    function options() {
      return {
        cwd: join(root, 'packages', 'app'),
        env: { ...process.env, npm_config_prefix: join(root, 'prefix') },
        encoding: 'utf8' as const,
        timeout: 10000,
      };
    }

    function detect() {
      return JSON.parse(
        execFileSync(
          process.execPath,
          [
            '-p',
            'JSON.stringify(require(process.argv[1]).getInstalledCliVersion())',
            join(scripts, 'check-dependency.js'),
          ],
          options()
        )
      );
    }

    function locate(args = ['--json']) {
      return spawnSync(process.execPath, [join(scripts, 'resolve-cli.js'), ...args], options());
    }

    beforeEach(() => {
      root = mkdtempSync(join(tmpdir(), 'claudelint workspace '));
      mkdirSync(join(root, 'packages', 'app'), { recursive: true });
    });
    afterEach(() => rmSync(root, { recursive: true, force: true }));

    it('locates a hoisted install without executing its entry point', () => {
      install(globalPkg(), '0.9.0');
      install(local(), '1.2.3');
      expect(detect()).toMatchObject({ version: '1.2.3', isGlobal: false });
      const result = locate();
      expect(result.stderr).toBe('');
      expect(result.status).toBe(0);
      const bin = realpathSync(join(local(), 'bin/claudelint'));
      expect(JSON.parse(result.stdout)).toEqual({ version: '1.2.3', isGlobal: false, bin });
      expect(locate([]).stdout.trim()).toBe(bin);
    });

    it('never forwards arguments to the CLI from the metadata command', () => {
      install(local(), '1.2.3');
      const result = locate(['--json', 'check-all']);
      expect(result.status).toBe(2);
      expect(result.stdout).toBe('');
      expect(result.stderr).toContain('Usage:');
    });

    it('uses the global npm package when the project has none', () => {
      install(globalPkg(), '0.9.0');
      expect(detect()).toMatchObject({ version: '0.9.0', isGlobal: true });
      expect(JSON.parse(locate().stdout)).toEqual({
        version: '0.9.0',
        isGlobal: true,
        bin: realpathSync(join(globalPkg(), 'bin/claudelint')),
      });
    });

    it('reports a missing package without installing anything', () => {
      expect(detect()).toBeNull();
      const result = locate();
      expect(result.status).toBe(1);
      expect(result.stderr).toContain('npm install --save-dev claude-code-lint');
    });

    it.each([
      ['a different package', { name: 'different-package' }],
      ['a different command', { bin: { other: 'bin/claudelint' } }],
      ['an unexpected entry point', { bin: { claudelint: 'bin/other' } }],
      ['a missing entry point', null],
    ])('rejects %s instead of silently switching to the global version', (_case, changes) => {
      install(globalPkg(), '0.9.0');
      install(local(), '1.2.3');
      const manifest = join(local(), 'package.json');
      const data = JSON.parse(readFileSync(manifest, 'utf8'));
      if (changes) writeFileSync(manifest, JSON.stringify({ ...data, ...changes }));
      else rmSync(join(local(), 'bin/claudelint'));
      expect(detect()).toBeNull();
      const result = locate();
      expect(result.status).toBe(1);
      expect(result.stdout).toBe('');
      expect(result.stderr).toContain('claude-code-lint');
    });
  });

  it.each(['plain-plugin', 'plugin with spaces', 'Türkçe eklenti'])(
    'passes the complete script path for %s',
    (directory) => {
      const root = mkdtempSync(join(tmpdir(), 'claudelint-hook-'));
      try {
        const pluginRoot = join(root, directory);
        const scripts = join(pluginRoot, '.claude-plugin', 'scripts');
        mkdirSync(scripts, { recursive: true });
        // Test command wiring without running the dependency check or accessing npm.
        writeFileSync(
          join(scripts, 'check-dependency.js'),
          'process.stdout.write("hook-started");'
        );
        const config = JSON.parse(readFileSync(join(__dirname, '../../hooks/hooks.json'), 'utf8'));
        const command = config.hooks.SessionStart[0].hooks[0].command;
        const shell =
          process.platform === 'win32'
            ? process.env.CLAUDE_CODE_GIT_BASH_PATH || 'C:/Program Files/Git/bin/bash.exe'
            : '/bin/sh';
        const output = execFileSync(shell, ['-c', command], {
          encoding: 'utf8',
          timeout: 10000,
          env: { ...process.env, CLAUDE_PLUGIN_ROOT: pluginRoot.replace(/\\/g, '/') },
        });
        expect(output).toBe('hook-started');
      } finally {
        rmSync(root, { recursive: true, force: true });
      }
    }
  );
});
