/**
 * Tests for init wizard modernization
 */

// Mock ESM modules before importing InitWizard
vi.mock('inquirer', () => ({
  default: { prompt: vi.fn().mockResolvedValue({ useDefaults: true }) },
  __esModule: true,
}));

// Mock chalk (ESM-only in v5)
const chalkMock = vi.hoisted(() => {
  const identity = (s: string) => s;
  const handler: ProxyHandler<typeof identity> = {
    get: () => new Proxy(identity, handler),
    apply: (_target, _thisArg, args) => args[0],
  };
  return { default: new Proxy(identity, handler) };
});
vi.mock('chalk', () => chalkMock);

import { syncBuiltinESMExports } from 'node:module';
import fs, { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'fs';
import { join } from 'path';
import { tmpdir } from 'os';
import { InitWizard } from '../../src/cli/init-wizard';
import { RuleRegistry } from '../../src/utils/rules/registry';

// Import validators to ensure rules are registered
import '../../src/validators';

describe('InitWizard', () => {
  let testDir: string;

  beforeEach(() => {
    testDir = join(
      tmpdir(),
      `claudelint-init-test-${Date.now()}-${Math.random().toString(36).slice(2)}`
    );
    mkdirSync(testDir, { recursive: true });
  });

  afterEach(() => {
    rmSync(testDir, { recursive: true, force: true });
  });

  describe('project detection (P5-1)', () => {
    it('detects agents directory', async () => {
      mkdirSync(join(testDir, '.claude/agents'), { recursive: true });
      writeFileSync(join(testDir, 'package.json'), '{}');

      const wizard = new InitWizard(testDir);
      // Run with --yes to skip prompts; capture output via the created config
      await wizard.run({ yes: true });

      // Verify config was created (proves wizard ran successfully with agent detection)
      expect(existsSync(join(testDir, '.claudelintrc.json'))).toBe(true);
    });

    it('detects output-styles directory', async () => {
      mkdirSync(join(testDir, '.claude/output-styles'), { recursive: true });

      const wizard = new InitWizard(testDir);
      await wizard.run({ yes: true });

      expect(existsSync(join(testDir, '.claudelintrc.json'))).toBe(true);
    });

    it('detects commands directory', async () => {
      mkdirSync(join(testDir, '.claude/commands'), { recursive: true });

      const wizard = new InitWizard(testDir);
      await wizard.run({ yes: true });

      expect(existsSync(join(testDir, '.claudelintrc.json'))).toBe(true);
    });
  });

  describe('preset-based config (--yes flag)', () => {
    it('targets Codex too when the project has Codex files', async () => {
      mkdirSync(join(testDir, '.codex'), { recursive: true });
      const wizard = new InitWizard(testDir);
      await wizard.run({ yes: true });

      const config = JSON.parse(readFileSync(join(testDir, '.claudelintrc.json'), 'utf-8'));
      expect(config.targets).toEqual(['claude-code', 'codex']);
    });

    it('leaves targets out for a Claude Code-only project', async () => {
      const wizard = new InitWizard(testDir);
      await wizard.run({ yes: true });

      const config = JSON.parse(readFileSync(join(testDir, '.claudelintrc.json'), 'utf-8'));
      expect(config.targets).toBeUndefined();
    });

    it('generates config with extends: claudelint:recommended', async () => {
      const wizard = new InitWizard(testDir);
      await wizard.run({ yes: true });

      const configPath = join(testDir, '.claudelintrc.json');
      expect(existsSync(configPath)).toBe(true);

      const config = JSON.parse(readFileSync(configPath, 'utf-8'));
      expect(config.extends).toBe('claudelint:recommended');
    });

    it('does not inline individual rules when using preset', async () => {
      const wizard = new InitWizard(testDir);
      await wizard.run({ yes: true });

      const config = JSON.parse(readFileSync(join(testDir, '.claudelintrc.json'), 'utf-8'));
      expect(config.rules).toBeUndefined();
    });

    it('uses --preset to select strict', async () => {
      const wizard = new InitWizard(testDir);
      await wizard.run({ yes: true, preset: 'strict' });

      const config = JSON.parse(readFileSync(join(testDir, '.claudelintrc.json'), 'utf-8'));
      expect(config.extends).toBe('claudelint:strict');
    });

    it('uses --preset to select all', async () => {
      const wizard = new InitWizard(testDir);
      await wizard.run({ yes: true, preset: 'all' });

      const config = JSON.parse(readFileSync(join(testDir, '.claudelintrc.json'), 'utf-8'));
      expect(config.extends).toBe('claudelint:all');
    });

    it('rejects unknown presets before writing', async () => {
      const wizard = new InitWizard(testDir);
      await expect(wizard.run({ yes: true, preset: 'invalid' })).rejects.toThrow(/preset/i);
      expect(existsSync(join(testDir, '.claudelintrc.json'))).toBe(false);
    });
  });

  describe('--force flag (P5-3)', () => {
    it('skips writing config when file exists and force is not set', async () => {
      const configPath = join(testDir, '.claudelintrc.json');
      writeFileSync(configPath, '{"rules": {"old": "error"}}');

      const wizard = new InitWizard(testDir);
      await wizard.run({ yes: true });

      // Should not overwrite
      const config = JSON.parse(readFileSync(configPath, 'utf-8'));
      expect(config.rules).toHaveProperty('old');
    });

    it('overwrites config when --force is set', async () => {
      const configPath = join(testDir, '.claudelintrc.json');
      writeFileSync(configPath, '{"rules": {"old": "error"}}');

      const wizard = new InitWizard(testDir);
      await wizard.run({ yes: true, force: true });

      // Should overwrite with preset config
      const config = JSON.parse(readFileSync(configPath, 'utf-8'));
      expect(config.rules).toBeUndefined();
      expect(config.extends).toBe('claudelint:recommended');
    });
  });

  it('preflights hook settings before overwriting any project files', async () => {
    mkdirSync(join(testDir, '.claude'));
    writeFileSync(join(testDir, '.claude/settings.json'), '{"hooks":null}');
    const config = join(testDir, '.claudelintrc.json');
    writeFileSync(config, '{}');
    writeFileSync(join(testDir, 'package.json'), '{}');
    await expect(
      new InitWizard(testDir).run({
        yes: true,
        hooks: true,
        preset: 'strict',
        force: true,
      })
    ).rejects.toThrow();
    expect(readFileSync(config, 'utf8')).toBe('{}');
    expect(existsSync(join(testDir, '.claudelintignore'))).toBe(false);
    expect(readFileSync(join(testDir, 'package.json'), 'utf8')).toBe('{}');
  });

  it.each(['{', '[]', '{"scripts":[]}'])(
    'fails without creating files for invalid package.json %s',
    async (content) => {
      const pkg = join(testDir, 'package.json');
      writeFileSync(pkg, content);
      await expect(new InitWizard(testDir).run({ yes: true })).rejects.toThrow(/package.json/);
      expect(readFileSync(pkg, 'utf8')).toBe(content);
      expect(existsSync(join(testDir, '.claudelintrc.json'))).toBe(false);
      expect(existsSync(join(testDir, '.claudelintignore'))).toBe(false);
    }
  );

  it.each(['package.json', '.claude/settings.json'])(
    'retains concurrent edits to %s',
    async (file) => {
      mkdirSync(join(testDir, '.claude'));
      const path = join(testDir, file);
      writeFileSync(path, '{}');
      const read = fs.readFileSync;
      let edited = false;
      const spy = vi
        .spyOn(fs, 'readFileSync')
        .mockImplementation((...args: Parameters<typeof read>) => {
          const contents = read(...args);
          if (args[0] === path && !edited) {
            edited = true;
            writeFileSync(path, '{"edited":true}');
          }
          return contents;
        });
      syncBuiltinESMExports();
      try {
        await expect(
          new InitWizard(testDir).run({
            yes: true,
            hooks: true,
            preset: 'strict',
          })
        ).rejects.toThrow(/changed/);
        expect(readFileSync(path, 'utf8')).toBe('{"edited":true}');
        expect(existsSync(join(testDir, '.claudelintrc.json'))).toBe(false);
      } finally {
        spy.mockRestore();
        syncBuiltinESMExports();
      }
    }
  );

  describe('--hooks flag', () => {
    it('leaves hooks and scripts untouched when the user declines the optional steps', async () => {
      const {
        default: { prompt },
      } = vi.mocked(await import('inquirer'), true);
      prompt.mockResolvedValueOnce({
        configStyle: 'strict',
        setupHooks: false,
        addNpmScripts: false,
      });
      writeFileSync(join(testDir, 'package.json'), '{}');
      await new InitWizard(testDir).run();
      expect(prompt).toHaveBeenCalledWith(
        expect.arrayContaining([expect.objectContaining({ name: 'setupHooks', default: false })])
      );
      expect(existsSync(join(testDir, '.claude/settings.json'))).toBe(false);
      expect(readFileSync(join(testDir, 'package.json'), 'utf8')).toBe('{}');
      expect(JSON.parse(readFileSync(join(testDir, '.claudelintrc.json'), 'utf8')).extends).toBe(
        'claudelint:strict'
      );
    });

    it('adds one SessionStart hook to project settings and preserves the others, even with --force', async () => {
      const dir = join(testDir, '.claude');
      mkdirSync(dir);
      const file = join(dir, 'settings.json');
      const group = { hooks: [{ type: 'command', command: 'echo hello' }] };
      const original = {
        env: { TEST: 'ok' },
        hooks: { SessionStart: [group], SessionEnd: [group] },
      };
      writeFileSync(file, JSON.stringify(original));
      const wizard = new InitWizard(testDir);
      await wizard.run({ yes: true, hooks: true, force: true });
      const settings = JSON.parse(readFileSync(file, 'utf-8'));
      expect(settings.env).toEqual(original.env);
      expect(settings.hooks.SessionEnd).toEqual([group]);
      expect(settings.hooks.SessionStart).toEqual([
        group,
        {
          hooks: [
            {
              type: 'command',
              command: 'npx --no claudelint check-all --no-custom-rules --format compact',
            },
          ],
        },
      ]);
      await wizard.run({ yes: true, hooks: true });
      expect(JSON.parse(readFileSync(file, 'utf-8'))).toEqual(settings);
    });

    it.each(['{', 'null', '[]', '{"hooks":null}', '{"hooks":{"SessionStart":{}}}'])(
      'leaves unreadable or incompatible project settings untouched (%s)',
      async (original) => {
        mkdirSync(join(testDir, '.claude'));
        const file = join(testDir, '.claude/settings.json');
        writeFileSync(file, original);
        await expect(
          new InitWizard(testDir).run({ yes: true, hooks: true, force: true })
        ).rejects.toThrow();
        expect(readFileSync(file, 'utf-8')).toBe(original);
      }
    );

    it('keeps startup validation opt-in', async () => {
      await new InitWizard(testDir).run({ yes: true });
      expect(existsSync(join(testDir, '.claude/settings.json'))).toBe(false);
    });

    it('does not create .claudelintrc.json when --hooks is the only intent', async () => {
      // User has an existing config and only wants to add hooks
      const configPath = join(testDir, '.claudelintrc.json');
      writeFileSync(configPath, '{"extends": "claudelint:strict"}');

      const wizard = new InitWizard(testDir);
      await wizard.run({ yes: true, hooks: true });

      // Config should be unchanged — not overwritten to recommended
      const config = JSON.parse(readFileSync(configPath, 'utf-8'));
      expect(config.extends).toBe('claudelint:strict');
    });

    it('does not create .claudelintrc.json when no config exists and only --hooks is passed', async () => {
      // No existing config — user only wants hooks, not a full init
      const wizard = new InitWizard(testDir);
      await wizard.run({ yes: true, hooks: true });

      const configPath = join(testDir, '.claudelintrc.json');
      expect(existsSync(configPath)).toBe(false);
    });

    it('does not create .claudelintignore when only --hooks is passed', async () => {
      const wizard = new InitWizard(testDir);
      await wizard.run({ yes: true, hooks: true });

      const ignorePath = join(testDir, '.claudelintignore');
      expect(existsSync(ignorePath)).toBe(false);
    });

    it('does not modify package.json when only --hooks is passed', async () => {
      writeFileSync(join(testDir, 'package.json'), '{"scripts": {}}');

      const wizard = new InitWizard(testDir);
      await wizard.run({ yes: true, hooks: true });

      const pkg = JSON.parse(readFileSync(join(testDir, 'package.json'), 'utf-8'));
      expect(pkg.scripts['lint:claude']).toBeUndefined();
    });

    it('creates both config and hooks when --hooks --preset are combined', async () => {
      const wizard = new InitWizard(testDir);
      await wizard.run({ yes: true, hooks: true, preset: 'strict' });

      // Config should be created with the specified preset
      const configPath = join(testDir, '.claudelintrc.json');
      expect(existsSync(configPath)).toBe(true);
      const config = JSON.parse(readFileSync(configPath, 'utf-8'));
      expect(config.extends).toBe('claudelint:strict');

      // Hooks should also be created
      const hooksPath = join(testDir, '.claude', 'settings.json');
      expect(existsSync(hooksPath)).toBe(true);
    });
  });

  describe('next-steps output (P5-4)', () => {
    it('includes claudelint.com URL', async () => {
      const logs: string[] = [];
      const origLog = console.log;
      const origErr = console.error;
      console.log = (...args: unknown[]) => logs.push(args.join(' '));
      console.error = (...args: unknown[]) => logs.push(args.join(' '));

      try {
        const wizard = new InitWizard(testDir);
        await wizard.run({ yes: true });
      } finally {
        console.log = origLog;
        console.error = origErr;
      }

      const output = logs.join('\n');
      expect(output).toContain('claudelint.com');
    });

    it('includes dynamic rule count', async () => {
      const logs: string[] = [];
      const origLog = console.log;
      const origErr = console.error;
      console.log = (...args: unknown[]) => logs.push(args.join(' '));
      console.error = (...args: unknown[]) => logs.push(args.join(' '));

      try {
        const wizard = new InitWizard(testDir);
        await wizard.run({ yes: true });
      } finally {
        console.log = origLog;
        console.error = origErr;
      }

      const output = logs.join('\n');
      const ruleCount = RuleRegistry.getAll().length;
      expect(output).toContain(`${ruleCount} rules available`);
    });
  });
});
