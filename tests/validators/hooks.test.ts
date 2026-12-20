import { HooksValidator } from '../../src/validators/hooks';
import { writeFile, mkdir } from 'fs/promises';
import { join } from 'path';
import { setupTestDir } from '../helpers/test-utils';

describe('HooksValidator', () => {
  const { getTestDir } = setupTestDir();

  async function createHooksFile(hooksObj: unknown) {
    const hooksDir = join(getTestDir(), '.claude', 'hooks');
    await mkdir(hooksDir, { recursive: true });

    const filePath = join(hooksDir, 'hooks.json');
    await writeFile(filePath, JSON.stringify({ hooks: hooksObj }, null, 2));
    return filePath;
  }

  describe('Orchestration', () => {
    it('should validate valid hooks configuration', async () => {
      const filePath = await createHooksFile({
        PreToolUse: [
          {
            matcher: 'Bash',
            hooks: [
              {
                type: 'command',
                command: 'echo test',
                timeout: 30000,
              },
            ],
          },
        ],
      });

      const validator = new HooksValidator({ path: filePath });
      const result = await validator.validate();

      expect(result.valid).toBe(true);
      expect(result.errors).toHaveLength(0);
    });

    it('should handle invalid JSON syntax', async () => {
      const hooksDir = join(getTestDir(), '.claude', 'hooks');
      await mkdir(hooksDir, { recursive: true });
      const filePath = join(hooksDir, 'hooks.json');
      await writeFile(filePath, '{ invalid json }');

      const validator = new HooksValidator({ path: filePath });
      const result = await validator.validate();

      expect(result.valid).toBe(false);
      expect(result.errors.length).toBeGreaterThan(0);
    });

    it('should handle schema validation errors', async () => {
      const hooksDir = join(getTestDir(), '.claude', 'hooks');
      await mkdir(hooksDir, { recursive: true });
      const filePath = join(hooksDir, 'hooks.json');
      await writeFile(filePath, JSON.stringify({ foo: 'bar' }));

      const validator = new HooksValidator({ path: filePath });
      const result = await validator.validate();

      expect(result.valid).toBe(false);
      expect(result.errors.length).toBeGreaterThan(0);
    });

    it('should aggregate results from multiple events', async () => {
      const filePath = await createHooksFile({
        PreToolUse: [
          {
            matcher: 'Write',
            hooks: [{ type: 'command', command: 'npm run lint' }],
          },
        ],
        PostToolUse: [
          {
            hooks: [{ type: 'prompt', prompt: 'Success!' }],
          },
        ],
        Stop: [
          {
            hooks: [{ type: 'command', command: 'echo "Done"' }],
          },
        ],
      });

      const validator = new HooksValidator({ path: filePath });
      const result = await validator.validate();

      expect(result.valid).toBe(true);
    });

    it('should handle missing hooks files', async () => {
      const originalCwd = process.cwd();
      process.chdir(getTestDir());

      try {
        const validator = new HooksValidator();
        const result = await validator.validate();

        expect(result.valid).toBe(true);
        expect(result.errors).toHaveLength(0);
        expect(result.warnings).toHaveLength(0);
      } finally {
        process.chdir(originalCwd);
      }
    });
  });
});

describe('HooksValidator with Codex hooks files', () => {
  const { getTestDir } = setupTestDir();

  async function inDir<T>(run: () => Promise<T>): Promise<T> {
    const originalCwd = process.cwd();
    process.chdir(getTestDir());
    try {
      return await run();
    } finally {
      process.chdir(originalCwd);
    }
  }

  it("finds .codex/hooks.json and checks it against Codex's format only", async () => {
    await mkdir(join(getTestDir(), '.codex'), { recursive: true });
    await writeFile(
      join(getTestDir(), '.codex', 'hooks.json'),
      JSON.stringify({
        hooks: {
          PreModelRequest: [
            { hooks: [{ type: 'command', command: 'echo hi', additionalContextLimit: 5000 }] },
          ],
          Notification: [{ hooks: [{ type: 'command', command: 'echo hi' }] }],
        },
      })
    );

    const result = await inDir(() => new HooksValidator().validate());
    expect(result.errors).toHaveLength(0);
    expect(result.warnings.map((w) => w.message)).toEqual([
      'Unknown hook event for Codex: Notification',
    ]);
  });

  it("finds the hooks files a plugin's Codex settings point to", async () => {
    await mkdir(join(getTestDir(), 'hooks'), { recursive: true });
    await writeFile(
      join(getTestDir(), 'plugin.json'),
      JSON.stringify({
        $schema: 'https://agent-plugins.org/schemas/1.1.0/plugin.schema.json',
        name: 'repo-policy',
        extensions: { 'com.openai': { hooks: ['./hooks/session.json'] } },
      })
    );
    await writeFile(
      join(getTestDir(), 'hooks', 'session.json'),
      JSON.stringify({ hooks: { SessionStart: [{ hooks: [{ type: 'http', url: 'x' }] }] } })
    );

    const result = await inDir(() => new HooksValidator().validate());
    expect(result.errors.map((e) => e.message)).toEqual(['Invalid hook type for Codex: http']);
  });
});

describe('HooksValidator with nested Codex project layers', () => {
  const { getTestDir } = setupTestDir();

  it('finds .codex/hooks.json in a subfolder', async () => {
    await mkdir(join(getTestDir(), 'app', '.codex'), { recursive: true });
    await writeFile(
      join(getTestDir(), 'app', '.codex', 'hooks.json'),
      JSON.stringify({ hooks: { Notification: [{ hooks: [{ type: 'command', command: 'x' }] }] } })
    );
    const originalCwd = process.cwd();
    process.chdir(getTestDir());
    try {
      const result = await new HooksValidator().validate();
      expect(result.warnings.map((w) => w.message)).toEqual([
        'Unknown hook event for Codex: Notification',
      ]);
    } finally {
      process.chdir(originalCwd);
    }
  });
});

describe('HooksValidator with unusual Codex hooks files', () => {
  const { getTestDir } = setupTestDir();

  it('finds a hooks file a manifest names without a .json extension', async () => {
    await mkdir(join(getTestDir(), 'hooks'), { recursive: true });
    await writeFile(
      join(getTestDir(), 'plugin.json'),
      JSON.stringify({
        $schema: 'https://agent-plugins.org/schemas/1.1.0/plugin.schema.json',
        name: 'repo-policy',
        extensions: { 'com.openai': { hooks: './hooks/session.conf' } },
      })
    );
    await writeFile(
      join(getTestDir(), 'hooks', 'session.conf'),
      JSON.stringify({ hooks: { SessionStart: [{ hooks: [{ type: 'http' }] }] } })
    );
    const originalCwd = process.cwd();
    process.chdir(getTestDir());
    try {
      const result = await new HooksValidator().validate();
      expect(result.errors.map((e) => e.message)).toEqual(['Invalid hook type for Codex: http']);
    } finally {
      process.chdir(originalCwd);
    }
  });

  it('skips git-root scripts when the hooks file is outside a repository', async () => {
    await mkdir(join(getTestDir(), '.codex'), { recursive: true });
    const filePath = join(getTestDir(), '.codex', 'hooks.json');
    await writeFile(
      filePath,
      JSON.stringify({
        hooks: {
          PreToolUse: [
            {
              hooks: [
                {
                  type: 'command',
                  command: 'python3 "$(git rev-parse --show-toplevel)/scripts/check.py"',
                },
              ],
            },
          ],
        },
      })
    );
    const result = await new HooksValidator({ path: filePath }).validate();
    expect(result.errors).toHaveLength(0);
  });
});

describe('HooksValidator with inline hooks in .codex/config.toml', () => {
  const { getTestDir } = setupTestDir();

  async function validateIn(dir: string) {
    const originalCwd = process.cwd();
    process.chdir(dir);
    try {
      return await new HooksValidator().validate();
    } finally {
      process.chdir(originalCwd);
    }
  }

  it("checks inline [hooks] tables against Codex's hook format", async () => {
    await mkdir(join(getTestDir(), '.codex'), { recursive: true });
    await writeFile(
      join(getTestDir(), '.codex', 'config.toml'),
      [
        'model = "gpt-5"',
        '',
        '[[hooks.Notification]]',
        '[[hooks.Notification.hooks]]',
        'type = "command"',
        'command = "echo hi"',
        '',
        '[[hooks.Stop]]',
        '[[hooks.Stop.hooks]]',
        'type = "http"',
        'url = "https://example.com"',
        '',
        '[hooks.state."/repo/.codex/config.toml:stop:0:0"]',
        'trusted_hash = "sha256:abc"',
      ].join('\n')
    );

    const result = await validateIn(getTestDir());
    expect(
      result.errors.map((e) => [e.message, e.file?.endsWith(join('.codex', 'config.toml'))])
    ).toEqual([['Invalid hook type for Codex: http', true]]);
    expect(
      result.warnings.map((w) => [w.message, w.file?.endsWith(join('.codex', 'config.toml'))])
    ).toEqual([['Unknown hook event for Codex: Notification', true]]);
  });

  it('accepts the command_windows spelling TOML allows', async () => {
    await mkdir(join(getTestDir(), '.codex'), { recursive: true });
    await writeFile(
      join(getTestDir(), '.codex', 'config.toml'),
      '[[hooks.PreToolUse]]\n[[hooks.PreToolUse.hooks]]\ntype = "command"\ncommand = "python3 check.py"\ncommand_windows = \'py -3 check.py\'\n'
    );

    const result = await validateIn(getTestDir());
    expect(result.errors).toEqual([]);
    expect(result.warnings).toEqual([]);
  });

  it('skips valid TOML without hooks and reports malformed TOML when run alone', async () => {
    await mkdir(join(getTestDir(), 'a', '.codex'), { recursive: true });
    await mkdir(join(getTestDir(), 'b', '.codex'), { recursive: true });
    await writeFile(join(getTestDir(), 'a', '.codex', 'config.toml'), 'model = "gpt-5"\n');
    await writeFile(join(getTestDir(), 'b', '.codex', 'config.toml'), '[[hooks.Stop\n');

    const result = await validateIn(getTestDir());
    expect(result.errors).toMatchObject([
      {
        file: expect.stringContaining(join('b', '.codex', 'config.toml')),
        message: expect.stringMatching(/Invalid TOML syntax/),
      },
    ]);
    expect(result.warnings).toEqual([]);
  });
});
