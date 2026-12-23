import { readdirSync, readFileSync, type Dirent } from 'fs';
import { dirname, join, relative } from 'path';
import type { RuleContext } from '../../types/rule';

/** History, evaluation cases and vendored code describe other states of the project. */
const SKIPPED_NAMES = new Set(['CHANGELOG.md', 'evals', 'evaluations', 'node_modules']);

/**
 * Whether the file is a SKILL.md that belongs to this project. A skill under a plain skills/
 * folder is meant to be installed elsewhere, so it names other projects' files and scripts.
 */
export function isProjectSkillFile(filePath: string): boolean {
  return /[\\/]\.(?:agents|claude)[\\/]skills[\\/].*[\\/]SKILL\.md$/.test(filePath);
}

export interface SkillDocument {
  /** Path from the skill folder, such as "references/setup.md" */
  name: string;
  content: string;
}

/** SKILL.md and the Markdown files beside it, which agents read as instructions. */
export function skillDocuments(context: RuleContext): SkillDocument[] {
  const skillDir = dirname(context.filePath);
  const documents: SkillDocument[] = [{ name: 'SKILL.md', content: context.fileContent }];
  if (context.isVirtual) return documents;

  const visit = (dir: string): void => {
    context.dependsOn?.(dir);
    let entries: Dirent[];
    try {
      entries = readdirSync(dir, { withFileTypes: true });
    } catch {
      return;
    }
    for (const entry of entries.sort((a, b) => a.name.localeCompare(b.name))) {
      const path = join(dir, entry.name);
      const name = relative(skillDir, path).split('\\').join('/');
      if (SKIPPED_NAMES.has(entry.name) || name === 'SKILL.md') continue;
      if (entry.isDirectory()) visit(path);
      if (!entry.isFile() || !entry.name.endsWith('.md')) continue;
      context.dependsOn?.(path);
      documents.push({ name, content: readFileSync(path, 'utf-8') });
    }
  };
  visit(skillDir);
  return documents;
}
