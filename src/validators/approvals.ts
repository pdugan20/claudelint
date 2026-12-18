import { FileValidator, ValidationResult, BaseValidatorOptions } from './file-validator';
import { findApprovalsFiles } from '../utils/filesystem/files';
import { VALIDATOR_FILE_PATTERNS } from '../utils/filesystem/patterns';
import { ValidatorRegistry } from '../utils/validators/factory';

// Auto-register all rules
import '../rules';

/**
 * Options specific to the Claude Approvals validator
 * Extends BaseValidatorOptions with no additional options
 */
export type ApprovalsValidatorOptions = BaseValidatorOptions;

/**
 * Validates Claude Approvals policy files and classifier definitions (YAML)
 */
export class ApprovalsValidator extends FileValidator {
  private basePath: string;

  constructor(options: ApprovalsValidatorOptions = {}) {
    super(options);
    this.basePath = options.path || process.cwd();
  }

  async validate(): Promise<ValidationResult> {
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
      this.markSkipped('no approvals.yml');
      return this.getResult();
    }

    this.markScanned(files);
    for (const file of files) {
      await this.validateFileContent(file, await this.readContent(file));
    }

    return this.getResult();
  }

  protected async findFilesToValidate(): Promise<string[]> {
    return this.options.path
      ? [this.options.path]
      : this.scopeToChangedFiles(await findApprovalsFiles(this.basePath));
  }

  private async validateFileContent(filePath: string, content: string): Promise<void> {
    this.setCurrentFile(filePath);
    await this.executeRulesForCategory('Approvals', filePath, content);
  }
}

// Register validator with factory
ValidatorRegistry.register(
  {
    id: 'approvals',
    name: 'Approvals Validator',
    description: 'Validates Claude Approvals policy files and classifier definitions',
    filePatterns: VALIDATOR_FILE_PATTERNS.approvals,
    enabled: true,
  },
  (options) => new ApprovalsValidator(options)
);
