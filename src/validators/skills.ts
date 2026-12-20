import { FileValidator, ValidationResult, BaseValidatorOptions } from './file-validator';
import { findSkillDirectories, readFileContent, fileExists } from '../utils/filesystem/files';
import { validateFrontmatterWithSchema } from '../utils/formats/schema';
import { SkillFrontmatterWithRefinements } from '../schemas/skill-frontmatter.schema';
import { SCRIPT_EXTENSIONS } from '../schemas/constants';
import { basename, join, dirname } from 'path';
import { readdir } from 'fs/promises';
import type { Dirent } from 'fs';
import { ValidatorRegistry } from '../utils/validators/factory';
import { filterIgnored } from '../utils/config/ignore';
import { VALIDATOR_FILE_PATTERNS } from '../utils/filesystem/patterns';

// Auto-register all rules
import '../rules';

/**
 * Options specific to Skills validator
 */
export interface SkillsValidatorOptions extends BaseValidatorOptions {
  /** Validate only a specific skill by name */
  skill?: string;
}

/**
 * Validates Claude Code skills for structure and frontmatter
 */
export class SkillsValidator extends FileValidator {
  private basePath: string;
  private explicitPath: boolean;
  private specificSkill?: string;

  constructor(options: SkillsValidatorOptions = {}) {
    super(options);
    this.basePath = options.path || process.cwd();
    this.explicitPath = Boolean(options.path);
    this.specificSkill = options.skill;
  }

  async validate(): Promise<ValidationResult> {
    // Handle stdin mode. Without this the validator globs the filesystem and ignores the
    // content it was handed, so `lintText`/`--stdin` on a SKILL.md validated nothing at all.
    // `validateSkill` takes the skill DIRECTORY and reads `SKILL.md` inside it, which
    // `readContent()` resolves back to the virtual file.
    const virtualFile = this.getVirtualFile();
    if (virtualFile) {
      this.trackValidatedFiles([virtualFile.path]);
      this.markScanned([virtualFile.path]);
      if (basename(virtualFile.path) === 'SKILL.md') {
        await this.validateSkill(dirname(virtualFile.path));
      } else {
        await this.executeRulesForCategory('Skills', virtualFile.path, virtualFile.content);
      }
      return this.getResult();
    }

    const skillFiles = await this.discoverFiles();
    const skillDirs = skillFiles.map((file) => dirname(file));
    this.trackValidatedFiles(skillFiles);

    if (skillDirs.length === 0) {
      this.markSkipped('no skills in .agents/skills/, .claude/skills/ or skills/');
      return this.getResult();
    }

    this.markScanned(skillFiles);

    for (const skillDir of skillDirs) {
      await this.validateSkill(skillDir);
    }

    return this.getResult();
  }

  /** Each skill's SKILL.md; see findSkillDirs() */
  protected async findFilesToValidate(): Promise<string[]> {
    return (await this.findSkillDirs()).map((dir) => join(dir, 'SKILL.md'));
  }

  private async findSkillDirs(): Promise<string[]> {
    // Ignore files can change script and metadata selection without changing the SKILL.md list.
    this.trackDependency(join(this.basePath, '.gitignore'));
    this.trackDependency(join(this.basePath, '.claudelintignore'));
    const allSkillDirs = await findSkillDirectories(this.basePath, {
      explicitPath: this.explicitPath,
    });

    if (this.specificSkill) {
      // Filter to specific skill
      return allSkillDirs.filter((dir) => basename(dir) === this.specificSkill);
    }

    // A skill is in scope when any file under it changed, not only its SKILL.md.
    return this.scopeDirsToChangedFiles(allSkillDirs);
  }

  private async validateSkill(skillDir: string): Promise<void> {
    const skillMdPath = join(skillDir, 'SKILL.md');

    // Check SKILL.md exists. In stdin mode the content was handed to us and there is no
    // directory on disk to look in -- the whole point is to lint a document that is not
    // (or not yet) a file.
    if (!this.isStdinMode()) {
      const exists = await fileExists(skillMdPath);
      if (!exists) {
        throw new Error(`SKILL.md not found in skill directory: ${skillDir}`);
      }
    }

    // Read content
    const content = await this.readContent(skillMdPath);

    // Parse disable comments
    this.parseDisableComments(skillMdPath, content);

    // Validate frontmatter
    this.validateFrontmatter(skillMdPath, content);

    // Execute ALL Skills rules on SKILL.md via category-based discovery
    // Rules filter themselves based on file type (SKILL.md vs script files)
    // This includes: string substitutions, referenced files, and all other validations
    await this.executeRulesForCategory('Skills', skillMdPath, content);

    // A virtual result belongs to exactly one input. Sibling edits have their own offsets.
    if (!this.isStdinMode()) {
      await this.checkScriptFiles(skillDir);
      await this.checkCodexMetadata(skillDir);
    }

    // Report unused disable directives if configured
    if (this.options.config?.reportUnusedDisableDirectives) {
      this.reportUnusedDisables(skillMdPath);
    }
  }

  private validateFrontmatter(filePath: string, content: string): void {
    // Use schema-based validation
    const { data: frontmatter, result } = validateFrontmatterWithSchema(
      content,
      SkillFrontmatterWithRefinements,
      filePath,
      'skill'
    );

    // Merge schema validation results (not configurable)
    this.mergeSchemaValidationResult(result);

    // If no frontmatter parsed, schema validation already reported the error
    if (!frontmatter) {
      return;
    }
  }

  private async checkScriptFiles(skillDir: string): Promise<void> {
    // Scripts sit beside SKILL.md or, as the Agent Skills specification lays a skill out,
    // anywhere under its scripts/ folder.
    const scriptPaths = [
      ...(await listScriptFiles(skillDir, 0, this.trackScriptFolder)),
      ...(await listScriptFiles(
        join(skillDir, 'scripts'),
        SCRIPTS_FOLDER_MAX_DEPTH,
        this.trackScriptFolder
      )),
    ];

    for (const scriptPath of filterIgnored(scriptPaths, this.basePath, this.options)) {
      this.trackDependency(scriptPath);
      let content: string;
      try {
        content = await readFileContent(scriptPath);
      } catch {
        // Unreadable script - skip it, as an unreadable skill folder is skipped
        continue;
      }

      // Execute ALL Skills rules on script files via category-based discovery
      // Rules filter themselves based on file type (SKILL.md vs script files)
      await this.executeRulesForCategory('Skills', scriptPath, content);
    }
  }

  /** A script added to or removed from a folder the validator looked in changes the result. */
  private trackScriptFolder = (dir: string): void => {
    this.trackDependency(dir);
  };

  /**
   * Run the Skills rules on the skill's agents/openai.yaml, when it has one. Only ChatGPT and
   * Codex read the file, so its presence is enough to check it, whatever the targets.
   */
  private async checkCodexMetadata(skillDir: string): Promise<void> {
    const metadataPath = join(skillDir, 'agents', 'openai.yaml');
    // Adding or removing the file after a cached run changes what's checked.
    this.trackDependency(metadataPath);
    if (!(await fileExists(metadataPath))) {
      return;
    }
    // The path is built here rather than discovered, so apply .claudelintignore to it directly.
    if (filterIgnored([metadataPath], this.basePath, this.options).length === 0) {
      return;
    }
    this.trackValidatedFiles([metadataPath]);
    const content = await readFileContent(metadataPath);
    await this.executeRulesForCategory('Skills', metadataPath, content);
  }
}

/** How many folders below scripts/ to look for scripts, e.g. scripts/lib/helpers/ */
const SCRIPTS_FOLDER_MAX_DEPTH = 3;

/** Folders under scripts/ that hold installed or generated code, not the skill's own scripts */
const SKIPPED_SCRIPT_FOLDERS = new Set(['node_modules', '__pycache__', 'venv']);

/**
 * List script files in a folder, and in its subfolders down to maxDepth levels. A missing
 * folder yields no scripts.
 */
async function listScriptFiles(
  dir: string,
  maxDepth: number,
  onFolder: (dir: string) => void
): Promise<string[]> {
  onFolder(dir);
  let entries: Dirent[];
  try {
    entries = await readdir(dir, { withFileTypes: true });
  } catch {
    return [];
  }

  const scripts: string[] = [];
  for (const entry of entries) {
    const entryPath = join(dir, entry.name);
    if (entry.isFile() && SCRIPT_EXTENSIONS.some((ext) => entry.name.endsWith(ext))) {
      scripts.push(entryPath);
    } else if (
      entry.isDirectory() &&
      maxDepth > 0 &&
      !entry.name.startsWith('.') &&
      !SKIPPED_SCRIPT_FOLDERS.has(entry.name)
    ) {
      scripts.push(...(await listScriptFiles(entryPath, maxDepth - 1, onFolder)));
    }
  }
  return scripts.sort();
}

// Register validator with factory
ValidatorRegistry.register(
  {
    id: 'skills',
    name: 'Skills Validator',
    description: 'Validates Claude Code skill directories and SKILL.md files',
    filePatterns: VALIDATOR_FILE_PATTERNS.skills,
    enabled: true,
  },
  (options) => new SkillsValidator(options)
);
