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
import { basename, dirname } from 'path';
import { readFile, realpath } from 'fs/promises';
import { z } from 'zod';
import {
  CODEX_INSTRUCTION_FILE_NAMES,
  codexInstructionFileIn,
  findCodexProjectRoot,
  isInsideDotFolder,
} from '../../utils/filesystem/files';

/** Codex's default project_doc_max_bytes: 32 KiB. */
export const DEFAULT_MAX_BYTES = 32768;

/**
 * Options for claude-md-codex-size rule
 */
export interface ClaudeMdCodexSizeOptions {
  /** Codex's project_doc_max_bytes, if the project raises it (default: 32768) */
  maxBytes?: number;
}

/**
 * The Codex instruction file this path is, or undefined. A CLAUDE.md that symlinks to an
 * AGENTS.md is validated under the CLAUDE.md path, so follow the link to find it.
 */
async function codexFileFor(
  filePath: string,
  readers: readonly string[] | undefined
): Promise<string | undefined> {
  const names: readonly string[] = CODEX_INSTRUCTION_FILE_NAMES;
  if (names.includes(basename(filePath))) {
    return filePath;
  }
  try {
    const target = await realpath(filePath);
    if (names.includes(basename(target))) {
      return target;
    }
    // Discovery found Codex reading this content through another path, such as an
    // AGENTS.md beside it that symlinks to this CLAUDE.md.
    if (readers?.includes('codex')) {
      const beside = await codexInstructionFileIn(dirname(filePath));
      if (beside && (await realpath(beside)) === target) {
        return beside;
      }
    }
    return undefined;
  } catch {
    return undefined;
  }
}

async function utf8Bytes(file: string): Promise<number> {
  return Buffer.byteLength(await readFile(file, 'utf8'), 'utf8');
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
    if (context.readers && !context.readers.includes('codex')) {
      return;
    }
    const codexFile = await codexFileFor(filePath, context.readers);
    if (!codexFile) {
      return;
    }

    // Apply Codex's own selection: the file must be the one Codex reads in its folder (an
    // override replaces AGENTS.md), and outside dot-folders such as .claude/, as in discovery.
    const directory = dirname(codexFile);
    // Creating or deleting an instruction file here or above changes which ones Codex reads.
    context.dependsOn?.(directory);
    const root = await findCodexProjectRoot(directory);
    if (root && isInsideDotFolder(root, directory)) {
      return;
    }
    const readHere = await codexInstructionFileIn(
      directory,
      context.isVirtual ? { path: codexFile, content: fileContent } : undefined
    );
    if (readHere && readHere !== codexFile) {
      return;
    }

    const maxBytes = (options as ClaudeMdCodexSizeOptions).maxBytes ?? DEFAULT_MAX_BYTES;
    const ownBytes = Buffer.byteLength(fileContent, 'utf8');

    let aboveBytes = 0;
    if (root && root !== directory) {
      let current = dirname(directory);
      while (true) {
        context.dependsOn?.(current);
        const file = await codexInstructionFileIn(current);
        if (file) {
          context.dependsOn?.(file);
          aboveBytes += await utf8Bytes(file);
        }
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
