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
    description: 'CLAUDE.md has too many sections making it hard to navigate',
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
        'Large CLAUDE.md files with many sections become difficult for both humans and Claude Code to ' +
        'navigate. When the number of markdown headings exceeds the configured threshold (default: 40), ' +
        'this rule warns that the file should be reorganized. Headings inside fenced code examples ' +
        'are excluded from the count. The recommended approach is to move topics into files under ' +
        '`.claude/rules/`, which Claude Code loads without an import. Give a file `paths` ' +
        'frontmatter when its instructions apply to specific files, so it loads only for them. ' +
        'This keeps each file focused and easier to maintain. The rule only checks ' +
        'top-level CLAUDE.md files and the AGENTS.md files Claude Code reads in their place, not ' +
        'files already in the `.claude/rules/` directory.',
      examples: {
        incorrect: [
          {
            description: 'A CLAUDE.md with too many sections (over 40 headings)',
            code:
              '# Project Instructions\n\n' +
              '## Git Workflow\n...\n\n## Code Style\n...\n\n## Testing\n...\n\n' +
              '## API Guidelines\n...\n\n## Database\n...\n\n## Auth\n...\n\n' +
              '## Logging\n...\n\n## Error Handling\n...\n\n## Deployment\n...\n\n' +
              '## Monitoring\n...\n\n## Security\n...\n\n## Performance\n...\n\n' +
              '## Accessibility\n...\n\n## i18n\n...\n\n## CI/CD\n...\n\n' +
              '## Docker\n...\n\n## Kubernetes\n...\n\n## AWS\n...\n\n' +
              '## Terraform\n...\n\n## Documentation\n...\n\n## Reviews\n...',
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
        'Move topics into files in the `.claude/rules/` directory, such as git instructions into ' +
        "`.claude/rules/git.md`. Claude Code loads rules files on its own, so CLAUDE.md doesn't " +
        'import them. Add `paths` frontmatter to a rules file whose instructions apply only to ' +
        'some files, so it loads only when Claude works with them.',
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
