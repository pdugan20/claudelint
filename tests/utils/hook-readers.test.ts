/**
 * Tests for which agents read a hooks file.
 */

import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'fs';
import { tmpdir } from 'os';
import { join } from 'path';
import {
  codexInlineHooksFile,
  codexPluginHookFiles,
  hookFilePluginRoot,
  hookFileProjectRoot,
  hookFileReaders,
  isCodexPluginHookFile,
} from '../../src/utils/formats/hook-readers';

const PORTABLE =
  '{"$schema":"https://agent-plugins.org/schemas/1.1.0/plugin.schema.json","name":"p"}';

describe('hookFileReaders', () => {
  let root: string;

  beforeEach(() => {
    root = mkdtempSync(join(tmpdir(), 'claudelint-hook-readers-'));
    mkdirSync(join(root, 'hooks'));
    writeFileSync(join(root, 'hooks', 'hooks.json'), '{}');
  });

  afterEach(() => {
    rmSync(root, { recursive: true, force: true });
  });

  const write = (path: string, content: string) => {
    mkdirSync(join(root, path, '..'), { recursive: true });
    writeFileSync(join(root, path), content);
  };

  it('treats .codex/hooks.json as Codex-only and settings files as Claude Code-only', () => {
    expect(hookFileReaders('/repo/.codex/hooks.json')).toEqual(['codex']);
    expect(hookFileReaders('/repo/.claude/settings.json')).toEqual(['claude-code']);
  });

  it('keeps hooks/hooks.json outside any plugin on the Claude Code checks', () => {
    expect(hookFileReaders(join(root, 'hooks', 'hooks.json'))).toEqual(['claude-code']);
  });

  it('gives a Claude Code plugin default hooks file to Claude Code', () => {
    write('.claude-plugin/plugin.json', '{"name":"p"}');
    expect(hookFileReaders(join(root, 'hooks', 'hooks.json'))).toEqual(['claude-code']);
  });

  it('gives a Codex plugin default hooks file to Codex', () => {
    write('.codex-plugin/plugin.json', '{"name":"p"}');
    expect(hookFileReaders(join(root, 'hooks', 'hooks.json'))).toEqual(['codex']);
  });

  it('shares hooks/hooks.json when a plugin ships both manifests', () => {
    write('.claude-plugin/plugin.json', '{"name":"p"}');
    write('plugin.json', PORTABLE);
    expect(hookFileReaders(join(root, 'hooks', 'hooks.json'))).toEqual(['claude-code', 'codex']);
  });

  it('follows Codex hooks paths, and drops the default when they are set', () => {
    write('.claude-plugin/plugin.json', '{"name":"p"}');
    write(
      'plugin.json',
      PORTABLE.replace('}', ',"extensions":{"com.openai":{"hooks":["./hooks/session.json"]}}}')
    );
    write('hooks/session.json', '{}');
    expect(hookFileReaders(join(root, 'hooks', 'session.json'))).toEqual(['codex']);
    expect(hookFileReaders(join(root, 'hooks', 'hooks.json'))).toEqual(['claude-code']);
    expect(codexPluginHookFiles([root])).toEqual([join(root, 'hooks', 'session.json')]);
  });

  it('finds the plugin for a hooks path nested deeper than three folders', () => {
    write(
      'plugin.json',
      PORTABLE.replace('}', ',"extensions":{"com.openai":{"hooks":"./a/b/c/d/hooks.json"}}}')
    );
    write('a/b/c/d/hooks.json', '{}');
    const nested = join(root, 'a', 'b', 'c', 'd', 'hooks.json');
    expect(hookFileReaders(nested)).toEqual(['codex']);
    expect(hookFilePluginRoot(nested)).toBe(root);
    expect(isCodexPluginHookFile(nested)).toBe(true);
    expect(isCodexPluginHookFile(join(root, 'hooks', 'hooks.json'))).toBe(false);
  });

  it('gives a Codex hooks file named settings.json to Codex', () => {
    write(
      'plugin.json',
      PORTABLE.replace('}', ',"extensions":{"com.openai":{"hooks":"./hooks/settings.json"}}}')
    );
    write('hooks/settings.json', '{}');
    expect(hookFileReaders(join(root, 'hooks', 'settings.json'))).toEqual(['codex']);
    expect(hookFileReaders(join(root, '.claude', 'settings.json'))).toEqual(['claude-code']);
  });

  it('finds the plugin root and the project root', () => {
    write('.codex-plugin/plugin.json', '{"name":"p"}');
    mkdirSync(join(root, '.git'));
    expect(hookFilePluginRoot(join(root, 'hooks', 'hooks.json'))).toBe(root);
    expect(hookFileProjectRoot(join(root, 'hooks', 'hooks.json'))).toBe(root);
  });
});

describe('codexInlineHooksFile', () => {
  it('turns inline [hooks] tables into hooks.json content', () => {
    const toml = [
      '[[hooks.PreToolUse]]',
      'matcher = "^Bash$"',
      '',
      '[[hooks.PreToolUse.hooks]]',
      'type = "command"',
      'command = "python3 check.py"',
      "command_windows = 'py -3 check.py'",
      'timeout = 30',
    ].join('\n');
    expect(JSON.parse(codexInlineHooksFile(toml) ?? '')).toEqual({
      hooks: {
        PreToolUse: [
          {
            matcher: '^Bash$',
            hooks: [
              {
                type: 'command',
                command: 'python3 check.py',
                commandWindows: 'py -3 check.py',
                timeout: 30,
              },
            ],
          },
        ],
      },
    });
  });

  it('leaves out hook trust records and managed hook folders', () => {
    const toml = [
      '[hooks]',
      'managed_dir = "/enterprise/hooks"',
      '',
      '[hooks.state."/repo/.codex/config.toml:pre_tool_use:0:0"]',
      'trusted_hash = "sha256:abc"',
      '',
      '[[hooks.Stop]]',
      '[[hooks.Stop.hooks]]',
      'type = "command"',
      'command = "echo done"',
    ].join('\n');
    expect(Object.keys(JSON.parse(codexInlineHooksFile(toml) ?? '').hooks)).toEqual(['Stop']);
  });

  it('keeps a misspelled event so it can be reported', () => {
    const toml =
      '[[hooks.PreTooluse]]\n[[hooks.PreTooluse.hooks]]\ntype = "command"\ncommand = "x"\n';
    expect(Object.keys(JSON.parse(codexInlineHooksFile(toml) ?? '').hooks)).toEqual(['PreTooluse']);
  });

  it('returns undefined without hook events or valid TOML', () => {
    expect(codexInlineHooksFile('[mcp_servers.docs]\nurl = "https://example.com"\n')).toBe(
      undefined
    );
    expect(codexInlineHooksFile('[hooks.state."x"]\ntrusted_hash = "y"\n')).toBe(undefined);
    expect(codexInlineHooksFile('[hooks\n')).toBe(undefined);
  });
});
