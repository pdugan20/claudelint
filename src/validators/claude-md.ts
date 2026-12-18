import { FileValidator, ValidationResult, BaseValidatorOptions } from './file-validator';
import {
  findAgentsMdFiles,
  findClaudeMdFiles,
  fileExists,
  resolvePath,
  withoutDuplicateAgentsMd,
} from '../utils/filesystem/files';
import { validateFrontmatterWithSchema } from '../utils/formats/schema';
import { RulesFrontmatterSchema } from '../schemas/rules-frontmatter.schema';
import { ValidatorRegistry } from '../utils/validators/factory';
import { resolveTargets, TargetAgent } from '../utils/config/types';
import { readFile, realpath } from 'fs/promises';
import { dirname, resolve } from 'path';
import { extractImportsWithLineNumbers } from '../utils/formats/markdown';

// Auto-register all rules
import '../rules';

/**
 * Options specific to CLAUDE.md validator
 * Extends BaseValidatorOptions with no additional options
 */
export type ClaudeMdValidatorOptions = BaseValidatorOptions;

/**
 * Validates CLAUDE.md files, and the AGENTS.md files Claude Code reads in their place,
 * for size, format, and structure
 */
export class ClaudeMdValidator extends FileValidator {
  private basePath: string;

  constructor(options: ClaudeMdValidatorOptions = {}) {
    super(options);
    this.basePath = options.path || process.cwd();
  }

  async validate(): Promise<ValidationResult> {
    // Handle stdin mode
    const virtualFile = this.getVirtualFile();
    if (virtualFile) {
      this.trackValidatedFiles([virtualFile.path]);
      this.markScanned([virtualFile.path]);
      await this.validateFileContent(virtualFile.path, virtualFile.content);
      return this.getResult();
    }

    const files = await this.discoverFiles();
    this.trackValidatedFiles(files);

    if (files.length === 0) {
      this.markSkipped('no CLAUDE.md or AGENTS.md');
      return this.getResult();
    }

    this.markScanned(files);

    for (const file of files) {
      await this.validateFile(file);
    }

    return this.getResult();
  }

  protected async findFilesToValidate(): Promise<string[]> {
    if (this.options.path) {
      // If specific path provided, validate just that file
      return [this.options.path];
    }

    // Otherwise find all CLAUDE.md files and the AGENTS.md files Claude Code reads by
    // default, narrowed to the VCS-changed set when --changed or --since is active.
    // Deduplicate after scoping, so a changed AGENTS.md is kept when an unchanged CLAUDE.md
    // symlinked to it is scoped out.
    // CLAUDE.md, CLAUDE.local.md and .claude/rules/ files belong to the Claude Code target.
    const targets = resolveTargets(this.options.config);
    const readers = new Map<string, Set<TargetAgent>>();
    const addReader = (files: string[], agent: TargetAgent): void => {
      for (const file of files) {
        const set = readers.get(file) ?? new Set<TargetAgent>();
        set.add(agent);
        readers.set(file, set);
      }
    };
    const instructionFilesSetting = this.options.config?.instructionFiles;
    if (targets.includes('claude-code')) {
      addReader(await findClaudeMdFiles(this.basePath), 'claude-code');
      addReader(
        await findAgentsMdFiles(this.basePath, instructionFilesSetting, ['claude-code']),
        'claude-code'
      );
    }
    if (targets.includes('codex')) {
      addReader(
        await findAgentsMdFiles(this.basePath, instructionFilesSetting, ['codex']),
        'codex'
      );
    }

    // Paths to the same content, such as a CLAUDE.md and the AGENTS.md it symlinks to or
    // from, are read by every agent that reads any of them. Merge before scoping, so a
    // --changed run that keeps only one of the paths still knows about the others.
    const realPaths = new Map<string, string>();
    const readersByRealPath = new Map<string, Set<TargetAgent>>();
    for (const [file, agents] of readers) {
      const real = await realpathOrSelf(file);
      realPaths.set(file, real);
      const merged = readersByRealPath.get(real) ?? new Set<TargetAgent>();
      agents.forEach((agent) => merged.add(agent));
      readersByRealPath.set(real, merged);
    }
    if (targets.includes('claude-code')) {
      const claudeRead = [...readers]
        .filter(([file]) => readersByRealPath.get(realPaths.get(file) ?? file)?.has('claude-code'))
        .map(([file]) => file);
      await addImportedReaders(claudeRead, readersByRealPath);
    }

    const kept = await withoutDuplicateAgentsMd(this.scopeToChangedFiles([...readers.keys()]));
    for (const file of kept) {
      const merged = readersByRealPath.get(realPaths.get(file) ?? file) ?? readers.get(file);
      this.fileReaders.set(resolve(file), [...(merged ?? [])]);
    }
    return kept;
  }

  private async validateFile(filePath: string): Promise<void> {
    // Check file exists first (operational error if missing)
    const exists = await fileExists(filePath);
    if (!exists) {
      throw new Error(`File not found: ${filePath}`);
    }

    // Read content
    const content = await this.readContent(filePath);
    await this.validateFileContent(filePath, content);
  }

  private async validateFileContent(filePath: string, content: string): Promise<void> {
    // Set current file for config resolution
    this.setCurrentFile(filePath);

    // Parse disable comments
    this.parseDisableComments(filePath, content);

    // Check for frontmatter (only in .claude/rules/*.md files)
    if (filePath.includes('.claude/rules/')) {
      await this.checkFrontmatter(filePath, content);
    }

    // Execute ALL CLAUDE.md rules via category-based discovery
    // All validation logic is in rule files under src/rules/claude-md/
    await this.executeRulesForCategory('CLAUDE.md', filePath, content);

    // Report unused disable directives if configured
    if (this.options.config?.reportUnusedDisableDirectives) {
      this.reportUnusedDisables(filePath);
    }
  }

  private async checkFrontmatter(filePath: string, content: string): Promise<void> {
    // Ensure async for API consistency
    await Promise.resolve();

    // Use schema-based validation
    const { data: frontmatter, result } = validateFrontmatterWithSchema(
      content,
      RulesFrontmatterSchema,
      filePath,
      'claude-md'
    );

    // Merge schema validation results (not configurable)
    this.mergeSchemaValidationResult(result);

    // If no frontmatter, that's okay - it's optional for rules files
    if (!frontmatter) {
      return;
    }
  }
}

/** The file's real path, or the path itself when it can't be resolved. */
async function realpathOrSelf(file: string): Promise<string> {
  try {
    return await realpath(file);
  } catch {
    return file;
  }
}

/** How many `@path` hops to follow when finding files Claude Code reads through imports. */
const MAX_IMPORT_HOPS = 5;

/**
 * Mark Claude Code as a reader of each discovered file it reaches through `@path` imports
 * from a file it reads, such as an AGENTS.md that a CLAUDE.md imports with @AGENTS.md.
 * Discovery alone gives that AGENTS.md only to Codex, since the CLAUDE.md beside it stops
 * Claude Code from reading it directly. Imports resolve from each file's own path, as the
 * import rules resolve them, and readers merge by real path.
 */
async function addImportedReaders(
  claudeRead: string[],
  readersByRealPath: Map<string, Set<TargetAgent>>
): Promise<void> {
  const visited = new Set<string>();
  let frontier = claudeRead.map((file) => resolve(file));
  for (let hop = 0; hop < MAX_IMPORT_HOPS && frontier.length > 0; hop++) {
    const next: string[] = [];
    for (const file of frontier) {
      if (visited.has(file)) continue;
      visited.add(file);
      let content: string;
      try {
        content = await readFile(file, 'utf8');
      } catch {
        continue;
      }
      for (const entry of extractImportsWithLineNumbers(content)) {
        const imported = resolvePath(dirname(file), entry.path);
        readersByRealPath.get(await realpathOrSelf(imported))?.add('claude-code');
        next.push(imported);
      }
    }
    frontier = next;
  }
}

// Register validator with factory
ValidatorRegistry.register(
  {
    id: 'claude-md',
    name: 'CLAUDE.md Validator',
    description:
      'Validates CLAUDE.md, AGENTS.md and AGENTS.override.md files for size, format, and structure',
    filePatterns: [
      '**/CLAUDE.md',
      '**/.claude/CLAUDE.md',
      '**/CLAUDE.local.md',
      '**/AGENTS.md',
      '**/AGENTS.override.md',
      '**/.claude/rules/*.md',
      '**/.claude/rules/**/*.md',
    ],
    enabled: true,
  },
  (options) => new ClaudeMdValidator(options)
);
