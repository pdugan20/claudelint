/**
 * Rule: claude-md-codex-size
 *
 * Codex joins the project instruction files from the project root down to the folder it
 * works in, and stops adding files once their combined size reaches project_doc_max_bytes,
 * 32 KiB by default. This rule adds up that chain for each AGENTS.md or AGENTS.override.md
 * Codex reads, and runs only when Codex is a configured target.
 *
 * Source: https://learn.chatgpt.com/docs/agent-configuration/agents-md
 * (docs-baseline/codex-agents-md.md). tests/upstream/instruction-size.test.ts fails if the
 * documented default changes.
 */

import { Rule } from '../../types/rule';
import { basename, dirname, join } from 'path';
import { stat, readFile, realpath } from 'fs/promises';
import { z } from 'zod';
import { CODEX_INSTRUCTION_FILE_NAMES } from '../../utils/filesystem/files';

/** Codex's default project_doc_max_bytes: 32 KiB. */
export const DEFAULT_MAX_BYTES = 32768;

/**
 * Options for claude-md-codex-size rule
 */
export interface ClaudeMdCodexSizeOptions {
  /** Codex's project_doc_max_bytes, if the project raises it (default: 32768) */
  maxBytes?: number;
}

async function exists(path: string): Promise<boolean> {
  try {
    await stat(path);
    return true;
  } catch {
    return false;
  }
}

/** The nearest folder at or above `directory` with a .git entry, which Codex treats as the project root. */
async function findProjectRoot(directory: string): Promise<string | undefined> {
  let current = directory;
  while (true) {
    if (await exists(join(current, '.git'))) {
      return current;
    }
    const parent = dirname(current);
    if (parent === current) {
      return undefined;
    }
    current = parent;
  }
}

/** Bytes of the instruction file Codex reads in a folder: the first non-empty one. */
async function instructionBytesIn(directory: string): Promise<number> {
  for (const name of CODEX_INSTRUCTION_FILE_NAMES) {
    try {
      const size = Buffer.byteLength(await readFile(join(directory, name), 'utf8'), 'utf8');
      if (size > 0) {
        return size;
      }
    } catch {
      // Not present; try the next name.
    }
  }
  return 0;
}

const CODEX_NAMES: readonly string[] = CODEX_INSTRUCTION_FILE_NAMES;

/**
 * The Codex instruction file this path is, or undefined. A CLAUDE.md that symlinks to an
 * AGENTS.md is validated under the CLAUDE.md path, so follow the link to find it.
 */
async function codexFileFor(filePath: string): Promise<string | undefined> {
  if (CODEX_NAMES.includes(basename(filePath))) {
    return filePath;
  }
  try {
    const target = await realpath(filePath);
    return CODEX_NAMES.includes(basename(target)) ? target : undefined;
  } catch {
    return undefined;
  }
}

/** Whether Codex reads a non-empty AGENTS.override.md in this folder instead of AGENTS.md. */
async function hasOverride(directory: string): Promise<boolean> {
  try {
    return (await stat(join(directory, 'AGENTS.override.md'))).size > 0;
  } catch {
    return false;
  }
}

export const rule: Rule = {
  meta: {
    id: 'claude-md-codex-size',
    name: 'Codex Project Instructions Size',
    description: 'Project instructions Codex reads here are over its combined size limit',
    category: 'CLAUDE.md',
    severity: 'warn',
    fixable: false,
    deprecated: false,
    since: '0.14.0',
    docUrl: 'https://claudelint.com/rules/claude-md/claude-md-codex-size',
    schema: z.object({
      maxBytes: z.number().positive().int().optional(),
    }),
    defaultOptions: {
      maxBytes: DEFAULT_MAX_BYTES,
    },
    docs: {
      recommended: true,
      summary:
        "Warns when the AGENTS.md files Codex combines for a folder are over Codex's 32 KiB limit.",
      rationale:
        'Codex stops adding project instructions at 32 KiB by default, so later files and the end of long ones are dropped.',
      details:
        'Codex reads one instruction file per folder, AGENTS.override.md or else AGENTS.md, from ' +
        'the project root down to the folder it works in, and joins them. It stops adding files ' +
        'once the combined size reaches `project_doc_max_bytes`, 32 KiB by default, so the ' +
        'instructions closest to the work are the ones cut. This rule adds up that chain for ' +
        'each instruction file Codex reads and reports it when the total is over `maxBytes`. ' +
        'The project root is the nearest folder with a `.git` entry; without one, Codex reads ' +
        'only the current folder.\n\n' +
        'The rule runs only when `targets` in your claudelint configuration includes ' +
        '`"codex"`. Your global `~/.codex/AGENTS.md` and fallback file names set in Codex\'s ' +
        'configuration are not counted.',
      examples: {
        incorrect: [
          {
            description: 'A root AGENTS.md and a package AGENTS.md that add up to more than 32 KiB',
            code:
              '# AGENTS.md (20 KiB)\n...\n\n' +
              '# packages/api/AGENTS.md (15 KiB)\n...\n\n' +
              '<!-- Working in packages/api, Codex reads 35 KiB and drops the end -->',
            language: 'markdown',
          },
        ],
        correct: [
          {
            description: 'Shared instructions at the root, kept short, with package details nearby',
            code: '# AGENTS.md (8 KiB)\n...\n\n' + '# packages/api/AGENTS.md (10 KiB)\n...',
            language: 'markdown',
          },
        ],
      },
      howToFix:
        'Trim the root AGENTS.md, which every folder inherits, and move instructions that only ' +
        "matter in one package into that package's AGENTS.md. Move multi-step procedures into " +
        'skills, which load only when used. If your team raises `project_doc_max_bytes` in ' +
        "Codex's configuration, set `maxBytes` to match.",
      optionExamples: [
        {
          description: 'Match a Codex configuration with project_doc_max_bytes = 65536',
          config: { maxBytes: 65536 },
        },
      ],
      options: {
        maxBytes: {
          type: 'number',
          description: "Codex's project_doc_max_bytes (default: 32768)",
          default: DEFAULT_MAX_BYTES,
          examples: [
            {
              description: 'Match a Codex configuration with project_doc_max_bytes = 65536',
              config: { maxBytes: 65536 },
            },
          ],
        },
      },
      whenNotToUse:
        "Turn it off if your team doesn't use Codex. It only runs when Codex is in `targets`.",
      relatedRules: ['claude-md-size'],
      furtherReading: [
        {
          title: 'Codex: Custom instructions with AGENTS.md',
          url: 'https://learn.chatgpt.com/docs/agent-configuration/agents-md',
        },
      ],
    },
  },

  validate: async (context) => {
    const { filePath, fileContent, options } = context;
    const targets = context.targets ?? ['claude-code'];
    if (!targets.includes('codex')) {
      return;
    }
    const codexFile = await codexFileFor(filePath);
    if (!codexFile) {
      return;
    }
    // Codex reads the override instead of AGENTS.md in the same folder.
    if (basename(codexFile) === 'AGENTS.md' && (await hasOverride(dirname(codexFile)))) {
      return;
    }

    const maxBytes = (options as ClaudeMdCodexSizeOptions).maxBytes ?? DEFAULT_MAX_BYTES;
    const ownBytes = Buffer.byteLength(fileContent, 'utf8');

    let aboveBytes = 0;
    const directory = dirname(codexFile);
    const root = await findProjectRoot(directory);
    if (root && root !== directory) {
      let current = dirname(directory);
      while (true) {
        aboveBytes += await instructionBytesIn(current);
        if (current === root) {
          break;
        }
        const parent = dirname(current);
        if (parent === current) {
          break;
        }
        current = parent;
      }
    }

    const total = ownBytes + aboveBytes;
    if (total <= maxBytes) {
      return;
    }
    context.report({
      message:
        aboveBytes === 0
          ? `File has ${total} bytes; Codex reads up to ${maxBytes}`
          : `Codex instructions reach ${total} bytes here with files above; it reads up to ${maxBytes}`,
      fix: 'Trim the root AGENTS.md, or move package-specific instructions closer to where they apply',
    });
  },
};
