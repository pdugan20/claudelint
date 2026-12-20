import { SchemaValidator, SchemaValidatorOptions } from './schema-validator';
import { findHooksFiles } from '../utils/filesystem/files';
import { z } from 'zod';
import { HooksConfigSchema } from './schemas';
import { ValidatorRegistry } from '../utils/validators/factory';
import { codexInlineHooksFile, hookFileReaders } from '../utils/formats/hook-readers';
import { isCodexConfigPath } from '../schemas/codex-config.schema';

// Auto-register all rules
import '../rules';

/**
 * Options specific to Hooks validator
 * Extends SchemaValidatorOptions with no additional options
 */
export type HooksValidatorOptions = SchemaValidatorOptions;

/**
 * Validates hooks files for Claude Code and Codex. A file only Codex reads is checked
 * against Codex's hook format by the Hooks rules, never against HooksConfigSchema. That
 * includes the inline [hooks] tables in Codex's .codex/config.toml, which the rules see as
 * the equivalent hooks.json.
 */
export class HooksValidator extends SchemaValidator<typeof HooksConfigSchema> {
  protected findConfigFiles(basePath: string): Promise<string[]> {
    return findHooksFiles(basePath, !this.options.mcpChecksToml);
  }

  protected getSchema(): typeof HooksConfigSchema {
    return HooksConfigSchema;
  }

  protected getNoFilesMessage(): string {
    return 'no hooks.json';
  }

  protected parseContent(filePath: string, content: string): unknown {
    if (!isCodexConfigPath(filePath)) return JSON.parse(content);
    return codexInlineHooksFile(content, !this.options.mcpChecksToml);
  }

  protected syntaxName(filePath: string): string {
    return isCodexConfigPath(filePath) ? 'TOML' : 'JSON';
  }

  protected isSchemaExempt(filePath: string): boolean {
    return !hookFileReaders(filePath).includes('claude-code');
  }

  protected async validateSchemaExemptFile(
    filePath: string,
    content: string,
    parsed: unknown
  ): Promise<void> {
    if (isCodexConfigPath(filePath)) {
      if (typeof parsed === 'string') {
        await this.executeRulesForCategory('Hooks', filePath, parsed);
      }
      return;
    }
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
    filePatterns: ['hooks/hooks.json', '**/.codex/hooks.json', '**/.codex/config.toml'],
    enabled: true,
  },
  (options) => new HooksValidator(options)
);
