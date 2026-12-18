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
    return findHooksFiles(basePath);
  }

  protected getSchema(): typeof HooksConfigSchema {
    return HooksConfigSchema;
  }

  protected getNoFilesMessage(): string {
    return 'no hooks.json';
  }

  /** The MCP validator reports TOML syntax errors in config.toml, so they aren't repeated here. */
  protected parseContent(filePath: string, content: string): unknown {
    return isCodexConfigPath(filePath) ? null : JSON.parse(content);
  }

  protected isSchemaExempt(filePath: string): boolean {
    return !hookFileReaders(filePath).includes('claude-code');
  }

  protected async validateSchemaExemptFile(filePath: string, content: string): Promise<void> {
    if (isCodexConfigPath(filePath)) {
      const inlineHooks = codexInlineHooksFile(content);
      if (inlineHooks !== undefined) {
        await this.executeRulesForCategory('Hooks', filePath, inlineHooks);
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
