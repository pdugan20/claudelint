import { SchemaValidator, SchemaValidatorOptions } from './schema-validator';
import { findHooksFiles } from '../utils/filesystem/files';
import { z } from 'zod';
import { HooksConfigSchema } from './schemas';
import { ValidatorRegistry } from '../utils/validators/factory';
import { hookFileReaders } from '../utils/formats/hook-readers';

// Auto-register all rules
import '../rules';

/**
 * Options specific to Hooks validator
 * Extends SchemaValidatorOptions with no additional options
 */
export type HooksValidatorOptions = SchemaValidatorOptions;

/**
 * Validates hooks files for Claude Code and Codex. A file only Codex reads is checked
 * against Codex's hook format by the Hooks rules, never against HooksConfigSchema.
 */
export class HooksValidator extends SchemaValidator<typeof HooksConfigSchema> {
  protected findConfigFiles(basePath: string): Promise<string[]> {
    return findHooksFiles(basePath);
  }

  protected getSchema(): typeof HooksConfigSchema {
    return HooksConfigSchema;
  }

  protected getNoFilesMessage(): string {
    return 'no hooks.json';
  }

  protected isSchemaExempt(filePath: string): boolean {
    return !hookFileReaders(filePath).includes('claude-code');
  }

  protected async validateSchemaExemptFile(filePath: string, content: string): Promise<void> {
    await this.executeRulesForCategory('Hooks', filePath, content);
  }

  protected async validateSemantics(
    filePath: string,
    _config: z.infer<typeof HooksConfigSchema>
  ): Promise<void> {
    // Read file content for rule execution
    const content = await this.readContent(filePath);

    // Execute ALL Hooks rules via category-based discovery
    // Rules cover: type validation, required fields, mutual exclusivity,
    // timeout validation (hooks-invalid-config), event name validation
    // (hooks-invalid-event), and script existence (hooks-missing-script)
    await this.executeRulesForCategory('Hooks', filePath, content);
  }
}

// Register validator with factory
ValidatorRegistry.register(
  {
    id: 'hooks',
    name: 'Hooks Validator',
    description: 'Validates Claude Code and Codex hooks files',
    filePatterns: ['hooks/hooks.json', '**/.codex/hooks.json'],
    enabled: true,
  },
  (options) => new HooksValidator(options)
);
