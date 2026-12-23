/**
 * Tests for skill-command-path-not-found rule
 */

import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'fs';
import { tmpdir } from 'os';
import { dirname, join } from 'path';
import { ClaudeLintRuleTester } from '../../helpers/rule-tester';
import { rule } from '../../../src/rules/skills/skill-command-path-not-found';

const ruleTester = new ClaudeLintRuleTester();
const FRONTMATTER = '---\nname: release-check\ndescription: Checks a release\n---\n\n';
const bash = (code: string): string => FRONTMATTER + '```bash\n' + code + '\n```';

describe('skill-command-path-not-found', () => {
  let root: string;
  let filePath: string;
  const write = (path: string, content = ''): string => {
    const file = join(root, path);
    mkdirSync(dirname(file), { recursive: true });
    writeFileSync(file, content);
    return file;
  };

  beforeEach(() => {
    root = mkdtempSync(join(tmpdir(), 'claudelint-skill-paths-'));
    write('package.json', '{}');
    write('scripts/check.mjs');
    write('docs/guide.md');
    write('.agents/skills/release-check/scripts/run.sh');
    filePath = write('.agents/skills/release-check/SKILL.md', FRONTMATTER);
  });
  afterEach(() => rmSync(root, { recursive: true, force: true }));

  it('checks scripts and files named in SKILL.md', async () => {
    const valid = [
      bash('node scripts/check.mjs --strict'),
      bash('npx tsx ./scripts/check.mjs'),
      bash('bash scripts/run.sh && ./scripts/run.sh'),
      bash('node scripts/my-script.mjs'),
      bash('node scripts/<name>.mjs'),
      bash('node "$SCRIPT"'),
      bash('cd web && node scripts/build.mjs'),
      bash('cd web\nnode scripts/build.mjs'),
      bash('# node scripts/gone.mjs'),
      bash('node scripts/check.mjs # replaces scripts/gone.mjs'),
      FRONTMATTER + 'Read `docs/guide.md:12` and `docs/guide.md#setup`.',
      FRONTMATTER + 'Writes `dist/report.json`.',
      FRONTMATTER + 'Other projects keep it in `lib/thing.ts`.',
      FRONTMATTER + 'Uses `and/or`, `text/html` and `v1.2/v1.3`.',
      FRONTMATTER + '```text\ndocs/sample-output.md\n```',
    ].map((content) => ({ content, filePath }));

    await ruleTester.run('skill-command-path-not-found', rule, {
      valid: [
        ...valid,
        { filePath, content: bash('node scripts/gone.mjs'), options: { ignorePaths: ['scripts/'] } },
        {
          filePath: write('skills/release-check/SKILL.md', FRONTMATTER),
          content: bash('node scripts/gone.mjs'),
        },
      ],
      invalid: [
        ...[
          bash('node scripts/gone.mjs'),
          bash('npx tsx --no-warnings scripts/gone.mjs --all'),
          bash('npm test && ./scripts/gone.mjs'),
          FRONTMATTER + 'Run `python3 scripts/gone.mjs`.',
          bash('echo "a # b" && node scripts/gone.mjs # run it'),
        ].map((content) => ({
          content,
          filePath,
          errors: [{ message: 'File does not exist: scripts/gone.mjs' }],
        })),
        {
          filePath,
          content: bash('node tools/gone.mjs'),
          errors: [{ message: 'File does not exist: tools/gone.mjs' }],
        },
        {
          filePath,
          content: FRONTMATTER + 'Read `docs/gone.md`. Then read `docs/gone.md` again.',
          errors: [{ message: 'File does not exist: docs/gone.md' }],
        },
      ],
    });
  });

  it('reruns when the first folder of a path or a nested repository appears', () => {
    const dependencies = new Set<string>();
    void rule.validate({
      filePath,
      fileContent: FRONTMATTER + 'Read `lib/gone.md`.',
      options: {},
      report: () => undefined,
      dependsOn: (path) => dependencies.add(path),
    });
    for (const name of ['lib', '.git', 'package.json']) {
      expect([...dependencies].some((path) => path.endsWith(name))).toBe(true);
    }
  });

  it('names the file and line for a supporting document', async () => {
    write('.agents/skills/release-check/references/steps.md', 'One\n\nSee `docs/gone.md`.');
    await ruleTester.run('skill-command-path-not-found', rule, {
      valid: [],
      invalid: [
        {
          filePath,
          content: FRONTMATTER,
          errors: [{ message: 'File does not exist: docs/gone.md (references/steps.md:3)' }],
        },
      ],
    });
  });
});
