import { FileValidator, ValidationResult, BaseValidatorOptions } from './file-validator';
import {
  codexInstructionFileIn,
  findAgentsMdFiles,
  realpathOrSelf,
  findClaudeMdFiles,
  fileExists,
  withoutDuplicateAgentsMd,
} from '../utils/filesystem/files';
import { RulesFrontmatterSchema } from '../schemas/rules-frontmatter.schema';
import { ValidatorRegistry } from '../utils/validators/factory';
import { resolveTargets, TargetAgent } from '../utils/config/types';
import { stat } from 'fs/promises';
import { basename, dirname, relative, resolve, sep } from 'path';
import { isWithin } from '../utils/filesystem/paths';
import { filterIgnored, withIgnoreOptions } from '../utils/config/ignore';
import { VALIDATOR_FILE_PATTERNS } from '../utils/filesystem/patterns';
import { ImportDocuments, MAX_IMPORT_HOPS, resolveImportPath } from '../utils/filesystem/imports';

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
  private readonly documents = ImportDocuments.current();

  async validate(): Promise<ValidationResult> {
    return this.documents.run(() => this.validateInstructions());
  }

  private async validateInstructions(): Promise<ValidationResult> {
    // Handle stdin mode
    const virtualFile = this.getVirtualFile();
    if (virtualFile) {
      if (!(await this.discoverFiles()).length) {
        this.markSkipped('no configured agent reads this file');
        return this.getResult();
      }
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
    const input = this.getVirtualFile();
    const selected = input?.path ?? this.selectedFile;
    const virtual = this.options.diskReaders ? undefined : (input ?? undefined);

    // Resolve readers before applying a single-file or Git selection. An unchanged
    // CLAUDE.md may still import the selected AGENTS.md.
    const requested = selected ?? this.selectedDirectory;
    let root = this.projectRoot;
    if (requested && !isWithin(root, requested)) {
      root = selected ? dirname(selected) : this.basePath;
    }
    const targets = resolveTargets(this.options.config);
    if (selected && !isAgentInstruction(selected)) {
      const agents: TargetAgent[] = [];
      if (targets.includes('claude-code')) agents.push('claude-code');
      if (targets.includes('codex')) {
        const beside = await codexInstructionFileIn(dirname(selected));
        const real = await realpathOrSelf(selected);
        if ((beside && (await realpathOrSelf(beside)) === real) || isAgentInstruction(real))
          agents.push('codex');
      }
      this.fileReaders.set(selected, agents);
      return agents.length ? [selected] : [];
    }
    const cached = this.options.diskReaders?.get(root);
    if (selected && cached) return this.selectInstruction(selected, cached);

    const readers = new Map<string, Set<TargetAgent>>();
    const addReader = (files: string[], agent: TargetAgent): void => {
      for (const file of files) {
        const set = readers.get(file) ?? new Set<TargetAgent>();
        set.add(agent);
        readers.set(file, set);
      }
    };
    const instructionFilesSetting = this.options.config?.instructionFiles;
    // A lint exclusion cannot change which instructions an agent actually reads.
    // Keep child packages separate, then filter the results before running any rules.
    await withIgnoreOptions({ ...this.options, ignore: false }, async () => {
      if (targets.includes('claude-code')) {
        addReader(await findClaudeMdFiles(root), 'claude-code');
        addReader(
          await findAgentsMdFiles(root, instructionFilesSetting, ['claude-code'], virtual),
          'claude-code'
        );
      }
      if (targets.includes('codex')) {
        addReader(
          await findAgentsMdFiles(root, instructionFilesSetting, ['codex'], virtual),
          'codex'
        );
      }
    });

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
      const imports = await this.importedInstructions(claudeRead, root, readersByRealPath);
      for (const file of imports) {
        addReader([file], 'claude-code');
        const real = await realpathOrSelf(file);
        realPaths.set(file, real);
        const merged = readersByRealPath.get(real) ?? new Set<TargetAgent>();
        merged.add('claude-code');
        readersByRealPath.set(real, merged);
      }
    }

    if (selected) {
      this.options.diskReaders?.set(root, readersByRealPath);
      return this.selectInstruction(selected, readersByRealPath);
    }
    const eligible = filterIgnored([...readers.keys()], root, this.options);
    const kept = await withoutDuplicateAgentsMd(this.scopeToChangedFiles(eligible));
    for (const file of kept) {
      const merged = readersByRealPath.get(realPaths.get(file) ?? file) ?? readers.get(file);
      this.fileReaders.set(resolve(file), [...(merged ?? [])]);
    }
    return kept;
  }

  private async selectInstruction(
    file: string,
    readers: ReadonlyMap<string, ReadonlySet<TargetAgent>>
  ): Promise<string[]> {
    const agents = readers.get(await realpathOrSelf(file));
    this.fileReaders.set(file, [...(agents ?? [])]);
    return agents?.size ? [file] : [];
  }

  /** Imports can introduce AGENTS.md even when fallback discovery is disabled. */
  private async importedInstructions(
    starts: string[],
    root: string,
    readers: Map<string, Set<TargetAgent>>
  ): Promise<string[]> {
    const visited = new Set<string>();
    const instructions = new Set<string>();
    const virtual = this.options.diskReaders ? undefined : this.getVirtualFile();
    let frontier = starts;
    for (let hop = 0; hop < MAX_IMPORT_HOPS && frontier.length; hop++) {
      const next = new Set<string>();
      for (const file of frontier) {
        if (visited.has(file)) continue;
        visited.add(file);
        this.trackDependency(file);
        const imports =
          virtual?.path === file
            ? this.documents.parse(virtual.content)
            : (await this.documents.read(file)).imports;
        for (const entry of imports) {
          const imported = resolveImportPath(file, entry.path);
          readers.get(await realpathOrSelf(imported))?.add('claude-code');
          if (
            isAgentInstruction(imported) &&
            isWithin(root, imported) &&
            !relative(root, imported).split(sep).includes('.agents') &&
            (virtual?.path === imported ||
              (await stat(imported).then(
                (info) => info.isFile(),
                () => false
              )))
          )
            instructions.add(imported);
          next.add(imported);
        }
      }
      frontier = [...next];
    }
    return [...instructions];
  }

  private async validateFile(filePath: string): Promise<void> {
    // Check file exists first (operational error if missing)
    const exists = await fileExists(filePath);
    if (!exists) {
      throw new Error(`File not found: ${filePath}`);
    }

    // Read content
    const { source, error } = await this.documents.read(filePath);
    if (error) throw error;
    await this.validateFileContent(filePath, source);
  }

  private async validateFileContent(filePath: string, content: string): Promise<void> {
    const schema = filePath.includes('.claude/rules/') ? RulesFrontmatterSchema : undefined;
    await this.validateMarkdown('CLAUDE.md', filePath, content, schema, 'claude-md');
  }
}

function isAgentInstruction(file: string): boolean {
  return ['AGENTS.md', 'AGENTS.override.md'].includes(basename(file));
}

// Register validator with factory
ValidatorRegistry.register(
  {
    id: 'claude-md',
    name: 'CLAUDE.md Validator',
    description:
      'Validates CLAUDE.md, AGENTS.md and AGENTS.override.md files for size, format, and structure',
    filePatterns: VALIDATOR_FILE_PATTERNS['claude-md'],
    enabled: true,
  },
  (options) => new ClaudeMdValidator(options)
);
