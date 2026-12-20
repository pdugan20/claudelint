import { FileValidator, ValidationResult, BaseValidatorOptions } from './file-validator';
import { findOutputStyleFiles } from '../utils/filesystem/files';
import { OutputStyleFrontmatterSchema } from '../schemas/output-style-frontmatter.schema';
import { extractFrontmatter } from '../utils/formats/markdown';
import { VALIDATOR_FILE_PATTERNS } from '../utils/filesystem/patterns';
import { getOutputStyleName } from '../utils/filesystem/paths';
import { ValidatorRegistry } from '../utils/validators/factory';

// Auto-register all rules
import '../rules';

/**
 * Options specific to Output Styles validator
 */
export interface OutputStylesValidatorOptions extends BaseValidatorOptions {
  /** Validate only a specific output style by name */
  outputStyle?: string;
}

/**
 * Validates Claude Code output styles for structure and frontmatter
 */
export class OutputStylesValidator extends FileValidator {
  private basePath: string;
  private specificOutputStyle?: string;

  constructor(options: OutputStylesValidatorOptions = {}) {
    super(options);
    this.basePath = options.path || process.cwd();
    this.specificOutputStyle = options.outputStyle;
  }

  async validate(): Promise<ValidationResult> {
    // Handle stdin mode. Without this the validator globs the filesystem and ignores the
    // content it was handed, so `lintText`/`--stdin` on an output style validated nothing.
    const virtualFile = this.getVirtualFile();
    if (virtualFile) {
      this.trackValidatedFiles([virtualFile.path]);
      this.markScanned([virtualFile.path]);
      await this.validateOutputStyle(virtualFile.path);
      return this.getResult();
    }

    const outputStyleFiles = await this.discoverFiles();
    this.trackValidatedFiles(outputStyleFiles);

    if (outputStyleFiles.length === 0) {
      this.markSkipped('no output styles');
      return this.getResult();
    }

    this.markScanned(outputStyleFiles);

    for (const outputStyleFile of outputStyleFiles) {
      await this.validateOutputStyle(outputStyleFile);
    }

    return this.getResult();
  }

  protected async findFilesToValidate(): Promise<string[]> {
    const allOutputStyleFiles = await findOutputStyleFiles(this.basePath);

    const scopedFiles = this.scopeToChangedFiles(allOutputStyleFiles);
    if (!this.specificOutputStyle) {
      return scopedFiles;
    }

    const matchingFiles: string[] = [];
    for (const file of scopedFiles) {
      const content = await this.readContent(file);
      let name = getOutputStyleName(file);
      try {
        const { frontmatter } = extractFrontmatter(content);
        if (typeof frontmatter?.name === 'string') name = frontmatter.name;
      } catch {
        // Fall back to the filename. Validation reports a malformed selected document.
      }
      if (name === this.specificOutputStyle) {
        matchingFiles.push(file);
      }
    }
    return matchingFiles;
  }

  private async validateOutputStyle(outputStylePath: string): Promise<void> {
    // Read content
    const content = await this.readContent(outputStylePath);

    await this.validateMarkdown(
      'OutputStyles',
      outputStylePath,
      content,
      OutputStyleFrontmatterSchema,
      'output-style'
    );
  }
}

// Register validator with factory
ValidatorRegistry.register(
  {
    id: 'output-styles',
    name: 'Output Styles Validator',
    description: 'Validates Claude Code output style structure and frontmatter',
    filePatterns: VALIDATOR_FILE_PATTERNS['output-styles'],
    enabled: true,
  },
  (options) => new OutputStylesValidator(options)
);
