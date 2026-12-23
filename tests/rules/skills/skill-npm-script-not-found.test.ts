/**
 * Tests for skill-npm-script-not-found rule
 */

import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'fs';
import { tmpdir } from 'os';
import { dirname, join } from 'path';
import { ClaudeLintRuleTester } from '../../helpers/rule-tester';
import { rule } from '../../../src/rules/skills/skill-npm-script-not-found';

const ruleTester = new ClaudeLintRuleTester();
const FRONTMATTER = '---\nname: release-check\ndescription: Checks a release\n---\n\n';

describe('skill-npm-script-not-found', () => {
  let root: string;
  const write = (path: string, content: string): string => {
    const file = join(root, path);
    mkdirSync(dirname(file), { recursive: true });
    writeFileSync(file, content);
    return file;
  };

  beforeEach(() => {
    root = mkdtempSync(join(tmpdir(), 'claudelint-skill-npm-'));
    write('package.json', JSON.stringify({ scripts: { build: 'tsc', 'release:check': 'node x' } }));
  });
  afterEach(() => rmSync(root, { recursive: true, force: true }));

  it('checks npm scripts named in SKILL.md', async () => {
    const filePath = join(root, '.agents/skills/release-check/SKILL.md');
    await ruleTester.run('skill-npm-script-not-found', rule, {
      valid: [
        { filePath, content: FRONTMATTER + 'Run `npm run release:check`.' },
        { filePath, content: FRONTMATTER + 'Run `npm run lint --workspace web`.' },
        { filePath, content: FRONTMATTER + 'Run `npm test`.' },
        { filePath, content: FRONTMATTER + 'Run `cd web && npm run web:build`.' },
        {
          filePath,
          content: FRONTMATTER + '```bash\ncd web\nnpm run web:build\n```\n\nRun `npm run build`.',
        },
        {
          filePath: join(root, '.agents/skills/release-check/notes.md'),
          content: 'npm run missing',
        },
        {
          // A distributed skill runs in other projects and names their scripts.
          filePath: join(root, 'skills/release-check/SKILL.md'),
          content: FRONTMATTER + 'Run `npm run missing`.',
        },
      ],
      invalid: [
        {
          filePath,
          content: FRONTMATTER + '```bash\nnpm run build\nnpm run relase:check\n```',
          errors: [{ message: 'npm script "relase:check" does not exist in package.json' }],
        },
        {
          filePath,
          content:
            FRONTMATTER + '```bash\ncd web\n```\n\n```bash\nnpm run missing\n```',
          errors: [{ message: 'npm script "missing" does not exist in package.json' }],
        },
        {
          filePath: join(root, '.claude/skills/release-check/SKILL.md'),
          content: FRONTMATTER + 'Run `pnpm run missing`.',
          errors: [{ message: 'npm script "missing" does not exist in package.json' }],
        },
      ],
    });
  });

  it('checks the Markdown files beside SKILL.md', async () => {
    const filePath = write('.agents/skills/release-check/SKILL.md', FRONTMATTER);
    write('.agents/skills/release-check/references/steps.md', 'First\n\nnpm run missing');
    write('.agents/skills/release-check/CHANGELOG.md', 'npm run removed-in-v2');
    write('.agents/skills/release-check/evals/case.md', 'npm run made-up');
    await ruleTester.run('skill-npm-script-not-found', rule, {
      valid: [],
      invalid: [
        {
          filePath,
          content: FRONTMATTER,
          errors: [{ message: 'npm script "missing" does not exist (references/steps.md:3)' }],
        },
      ],
    });
  });
});
