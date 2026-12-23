/**
 * Rule: skill-command-path-not-found
 *
 * Warns when a skill names a script or project file that doesn't exist.
 */

import { Rule, RuleContext } from '../../types/rule';
import { existsSync, realpathSync } from 'fs';
import { dirname, join, resolve } from 'path';
import { z } from 'zod';
import { markdownLines, unlinkedCodeSpans } from '../../utils/formats/markdown';
import { changesDirectory } from '../../utils/npm-scripts';
import { isProjectSkillFile, skillDocuments } from '../../utils/filesystem/skill-documents';

export interface SkillCommandPathNotFoundOptions {
  /** Paths, or folders ending in a slash, that may be missing */
  ignorePaths?: string[];
}

const SHELL_LANGUAGES = new Set(['bash', 'sh', 'shell', 'zsh', 'console']);
const RUNNERS = new Set([
  'bash',
  'bun',
  'node',
  'python',
  'python3',
  'ruby',
  'sh',
  'source',
  'ts-node',
  'tsx',
  'zsh',
]);
const SCRIPT = /\.(?:[cm]?[jt]s|sh|bash|zsh|py|rb)$/;
const FILE = /^(?:\.\/)?[\w.@-]+(?:\/[\w.@-]+)+\.[a-z][a-z0-9]{0,9}$/i;
/** Names people use to stand in for a real file. */
const PLACEHOLDER =
  /(?:^|[/._-])(?:my|your|example|sample|some|foo|bar|new|name|path|xxx+|yyyy|nnn+)(?=[/._-]|$)/i;
/** Folders whose files are built or written at run time. */
const GENERATED = /^(?:\.\/)?(?:build|coverage|dist|node_modules|out|output|temp|tmp)\//;

const cleaned = (token: string): string =>
  token.replace(/^['"(]+|['"),;:]+$/g, '').replace(/(?::\d+(?:-\d+)?|#.*)$/, '');

/** The nearest folder with a .git entry, or else the nearest with a package.json. */
function findProjectRoot(start: string, dependsOn?: (path: string) => void): string | undefined {
  let packageRoot: string | undefined;
  for (let dir = start; ; dir = dirname(dir)) {
    dependsOn?.(join(dir, '.git'));
    dependsOn?.(join(dir, 'package.json'));
    if (existsSync(join(dir, '.git'))) return dir;
    if (!packageRoot && existsSync(join(dir, 'package.json'))) packageRoot = dir;
    if (dirname(dir) === dir) return packageRoot;
  }
}

/** Drops a trailing shell comment, but keeps a # inside quotes. */
const withoutComment = (code: string): string =>
  code.replace(/^((?:[^'"#]|'[^']*'|"[^"]*"|(?<=\S)#)*?)\s#.*$/, '$1');

/** Files a line of shell or an inline code span refers to. */
function* pathsIn(code: string): Generator<{ path: string; isCommand: boolean }> {
  if (/^\s*#/.test(code) || changesDirectory(code)) return;
  for (const command of withoutComment(code).split(/&&|\|\||[;|]/)) {
    const tokens = command
      .trim()
      .replace(/^\$\s+/, '')
      .split(/\s+/)
      .map(cleaned);
    const runner = tokens.findIndex((token) => RUNNERS.has(token));
    const script =
      runner === -1
        ? 0
        : tokens.findIndex((t, i) => i > runner && !t.startsWith('-') && t !== 'run');
    for (const [index, token] of tokens.entries()) {
      const isRun = index === script && (runner !== -1 || token.startsWith('./'));
      const isCommand = isRun && SCRIPT.test(token) && /^[\w./@-]+$/.test(token);
      if (isCommand || FILE.test(token)) yield { path: token, isCommand };
    }
  }
}

function* codeIn(content: string): Generator<{ code: string; line: number }> {
  // After a cd, relative paths point somewhere else until the block ends.
  let isElsewhere = false;
  for (const line of markdownLines(content)) {
    if (line.kind !== 'code') isElsewhere = false;
    if (line.kind !== 'code' || !SHELL_LANGUAGES.has(line.language)) continue;
    isElsewhere ||= changesDirectory(line.code);
    if (!isElsewhere) yield { code: line.code, line: line.number };
  }
  for (const { raw, line } of unlinkedCodeSpans(content)) {
    yield { code: raw.replace(/^`+\s?|\s?`+$/g, ''), line };
  }
}

export const rule: Rule = {
  meta: {
    id: 'skill-command-path-not-found',
    name: 'Skill Command Path Not Found',
    description: 'Skill names a script or project file that does not exist',
    category: 'Skills',
    severity: 'warn',
    fixable: false,
    deprecated: false,
    since: '1.1.0',
    docUrl: 'https://claudelint.com/rules/skills/skill-command-path-not-found',
    schema: z.object({ ignorePaths: z.array(z.string()).optional() }),
    defaultOptions: { ignorePaths: [] },
    docs: {
      strict: true,
      summary: 'Warns when a skill names a script or project file that does not exist.',
      rationale:
        'An agent that follows the skill runs a missing script or looks for a missing file.',
      details:
        'claudelint reads inline code and shell blocks in SKILL.md and the Markdown files beside ' +
        'it. It looks for each path from the skill folder and from the project root.\n\n' +
        'A path outside a command is checked only when its first folder exists. Placeholders ' +
        'such as my-file.ts, build output and commands after cd are skipped. Only skills in ' +
        '.agents/skills and .claude/skills are checked.',
      examples: {
        incorrect: [
          {
            description: 'The script was deleted',
            code: '---\nname: release-check\ndescription: Checks a release before publication\n---\n\n```bash\nnode scripts/check-relase.mjs\n```',
            language: 'markdown',
          },
        ],
        correct: [
          {
            description: 'The script exists',
            code: '---\nname: release-check\ndescription: Checks a release before publication\n---\n\n```bash\nnode scripts/check-release.mjs\n```',
            language: 'markdown',
          },
        ],
      },
      howToFix:
        'Correct the path, or remove the step if the file is gone. List a file that is created at run time in ignorePaths.',
      options: {
        ignorePaths: {
          type: 'string[]',
          description: 'Paths that may be missing. End a folder with a slash to cover its files',
          default: [],
        },
      },
      optionExamples: [
        {
          description: 'Allow a local file and everything in a report folder',
          config: { ignorePaths: ['config/local.json', 'reports/'] },
        },
      ],
      whenNotToUse:
        'Disable this rule for a project skill that also runs in other repositories and names their files.',
      relatedRules: ['skill-npm-script-not-found', 'skill-referenced-file-not-found'],
    },
  },

  validate: (context: RuleContext) => {
    if (!isProjectSkillFile(context.filePath) || context.isVirtual) return;

    let skillDir = dirname(context.filePath);
    try {
      skillDir = realpathSync(skillDir);
    } catch {
      return;
    }
    const root = findProjectRoot(skillDir, context.dependsOn);
    if (!root) return;
    const { ignorePaths = [] } = context.options as SkillCommandPathNotFoundOptions;
    const isIgnored = (path: string): boolean =>
      ignorePaths.some((entry) => (entry.endsWith('/') ? path.startsWith(entry) : path === entry));

    for (const { name, content } of skillDocuments(context)) {
      const reported = new Set<string>();
      const bases = [dirname(join(skillDir, name)), skillDir, root];
      for (const { code, line } of codeIn(content)) {
        for (const { path: written, isCommand } of pathsIn(code)) {
          const path = written.replace(/^\.\//, '');
          if (PLACEHOLDER.test(path) || GENERATED.test(path) || path.startsWith('/')) continue;
          if (isIgnored(path) || reported.has(path)) continue;
          const candidates = bases.map((base) => resolve(base, path));
          candidates.forEach((candidate) => context.dependsOn?.(candidate));
          if (candidates.some((candidate) => existsSync(candidate))) continue;
          const [folder] = path.split('/');
          const folders = bases.map((base) => join(base, folder));
          folders.forEach((path) => context.dependsOn?.(path));
          if (!isCommand && !folders.some((path) => existsSync(path))) continue;

          reported.add(path);
          const isSkillFile = name === 'SKILL.md';
          context.report({
            message: isSkillFile
              ? `File does not exist: ${path}`
              : `File does not exist: ${path} (${name}:${line})`,
            line: isSkillFile ? line : undefined,
          });
        }
      }
    }
  },
};
