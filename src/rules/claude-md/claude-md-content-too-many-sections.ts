/**
 * Rule: claude-md-content-too-many-sections
 *
 * Validates that CLAUDE.md files, and the AGENTS.md files Claude Code reads in their place,
 * don't have excessive sections that make navigation difficult.
 * Too many sections indicate the file should be split into separate imported files.
 */

import { Rule } from '../../types/rule';
import { stripFencedCodeBlocks } from '../../utils/formats/markdown';
import { HEADING_RE } from '../../utils/patterns';
import { z } from 'zod';

/**
 * Options for claude-md-content-too-many-sections rule
 */
export interface ClaudeMdContentTooManySectionsOptions {
  /** Maximum number of sections (markdown headings) before warning (default: 40) */
  maxSections?: number;
}

/**
 * CLAUDE.md content organization rule implementation
 */
export const rule: Rule = {
  meta: {
    id: 'claude-md-content-too-many-sections',
    name: 'CLAUDE.md Too Many Sections',
    description: 'Instruction file exceeds the configured heading limit',
    category: 'CLAUDE.md',
    severity: 'warn',
    fixable: false,
    deprecated: false,
    since: '0.2.0',
    docUrl: 'https://claudelint.com/rules/claude-md/claude-md-content-too-many-sections',
    schema: z.object({
      maxSections: z.number().positive().int().optional(),
    }),
    defaultOptions: {
      maxSections: 40,
    },
    docs: {
      recommended: true,
      summary:
        'Warns when a CLAUDE.md or AGENTS.md file has too many heading sections, suggesting it should be split.',
      rationale:
        'A bloated CLAUDE.md is hard for both humans and the AI to navigate, reducing instruction effectiveness.',
      details:
        'More than `maxSections` headings in a `CLAUDE.md` or `AGENTS.md` file trigger a ' +
        'warning. The default is 40. Headings inside fenced code blocks and files under ' +
        '`.claude/rules/` are excluded.\n\n' +
        'A long list of headings can make project instructions difficult to navigate.',
      examples: {
        incorrect: [
          {
            description: 'Four headings with `maxSections` set to 3',
            code: '# Project\n\n## Setup\n\n## Testing\n\n## Deployment',
            language: 'markdown',
          },
        ],
        correct: [
          {
            description:
              'A short CLAUDE.md, with topics in .claude/rules/ files that Claude Code loads on its own',
            code:
              '# Project Instructions\n\n' +
              '## Overview\n\nBrief project description.\n\n' +
              '## Build and Test\n\n- `npm test` runs the suite\n\n' +
              '<!-- Also loaded: .claude/rules/git.md, .claude/rules/testing.md, and\n' +
              '.claude/rules/api.md with paths: "src/api/**" -->',
            language: 'markdown',
          },
        ],
      },
      howToFix:
        'Move Claude Code topics into separate files in `.claude/rules/`, which load without ' +
        'imports. Add `paths` frontmatter for instructions that apply only to matching files.',
      optionExamples: [
        {
          description: 'Allow up to 30 sections before warning',
          config: { maxSections: 30 },
        },
        {
          description: 'Strict mode: warn after 10 sections',
          config: { maxSections: 10 },
        },
      ],
      whenNotToUse:
        'Disable this rule if your project intentionally maintains a single large CLAUDE.md ' +
        'file and the team finds the flat structure easier to manage.',
      relatedRules: ['claude-md-import-missing', 'claude-md-size'],
    },
  },

  validate: (context) => {
    const { filePath, fileContent, options } = context;

    // Only validate main CLAUDE.md and AGENTS.md files (not imported rules)
    const isMainInstructionFile = filePath.endsWith('CLAUDE.md') || filePath.endsWith('AGENTS.md');
    if (!isMainInstructionFile || filePath.includes('.claude/rules/')) {
      return;
    }

    // Get configured threshold (already has default from meta.defaultOptions)
    const maxSections = (options as ClaudeMdContentTooManySectionsOptions).maxSections ?? 40;

    // Count markdown headings (sections)
    const headingRegex = new RegExp(HEADING_RE.source, 'gm');
    const headings = stripFencedCodeBlocks(fileContent).match(headingRegex) || [];
    const sectionCount = headings.length;

    if (sectionCount > maxSections) {
      context.report({
        message: `Too many sections (${sectionCount}, max ${maxSections})`,
        fix: 'Split content into topic-specific files in .claude/rules/ directory',
      });
    }
  },
};
