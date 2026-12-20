import { execFileSync } from 'child_process';
import { mkdtempSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'fs';
import { tmpdir } from 'os';
import { delimiter, join } from 'path';

describe('SessionStart hook command', () => {
  it('prefers the workspace install and falls back to a global CLI when absent', () => {
    const root = mkdtempSync(join(tmpdir(), 'claudelint workspace '));
    try {
      const cwd = join(root, 'packages', 'app');
      const pkg = join(root, 'node_modules', 'claude-code-lint');
      mkdirSync(cwd, { recursive: true });
      mkdirSync(pkg, { recursive: true });
      writeFileSync(join(pkg, 'package.json'), '{"name":"claude-code-lint","version":"1.2.3"}');
      writeFileSync(join(root, 'claudelint'), '#!/bin/sh\necho "claudelint v0.9.0"\n', {
        mode: 0o755,
      });
      writeFileSync(join(root, 'claudelint.cmd'), '@echo claudelint v0.9.0\r\n');
      const hook = join(__dirname, '../../.claude-plugin/scripts/check-dependency.js');
      const detect = () =>
        JSON.parse(
          execFileSync(
            process.execPath,
            ['-p', 'JSON.stringify(require(process.argv[1]).getInstalledCliVersion())', hook],
            {
              cwd,
              encoding: 'utf8',
              env: { ...process.env, PATH: root + delimiter + process.env.PATH },
            }
          )
        );
      expect(detect()).toEqual({ version: '1.2.3', isGlobal: false });
      rmSync(pkg, { recursive: true });
      expect(detect()).toEqual({ version: '0.9.0', isGlobal: true });
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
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
