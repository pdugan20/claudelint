import { SchemaValidator, SchemaValidatorOptions } from './schema-validator';
import {
  findMarketplaceManifests,
  findPluginManifests,
  readFileContent,
} from '../utils/filesystem/files';
import { isPortablePluginManifest } from '../utils/formats/plugin-manifest';
import { basename } from 'path';
import { z } from 'zod';
import { PluginManifestSchema } from './schemas';
import { ValidatorRegistry } from '../utils/validators/factory';

// Auto-register all rules
import '../rules';

/**
 * Options specific to Plugin validator
 * Extends SchemaValidatorOptions with no additional options
 */
export type PluginValidatorOptions = SchemaValidatorOptions;

/**
 * Validates Claude Code plugin manifests (plugin.json) and marketplace manifests
 * (.claude-plugin/marketplace.json)
 */
export class PluginValidator extends SchemaValidator<typeof PluginManifestSchema> {
  protected async findConfigFiles(basePath: string): Promise<string[]> {
    const [manifests, marketplaces] = await Promise.all([
      findPluginManifests(basePath),
      findMarketplaceManifests(basePath),
    ]);
    return [...(await this.withoutPortableManifests(manifests)), ...marketplaces];
  }

  /**
   * Drop portable Agent Plugins manifests. A root plugin.json that declares the Agent
   * Plugins `$schema` sits beside `.claude-plugin/plugin.json` by design and follows a
   * different schema, so checking it against the Claude Code manifest schema reports
   * problems that aren't there.
   */
  private async withoutPortableManifests(manifests: string[]): Promise<string[]> {
    const kept: string[] = [];
    for (const file of manifests) {
      let content: string;
      try {
        content = await readFileContent(file);
      } catch {
        kept.push(file);
        continue;
      }
      if (!isPortablePluginManifest(content)) {
        kept.push(file);
      }
    }
    return kept;
  }

  protected getSchema(): typeof PluginManifestSchema {
    return PluginManifestSchema;
  }

  protected getNoFilesMessage(): string {
    return 'no plugin.json';
  }

  /**
   * marketplace.json is not a plugin manifest — it has owner/plugins and legitimately lacks
   * plugin fields. Validating it against PluginManifestSchema would emit misleading errors,
   * so it skips the schema step; plugin-invalid-marketplace-manifest validates it against
   * MarketplaceMetadataSchema instead.
   */
  protected isSchemaExempt(filePath: string): boolean {
    return basename(filePath) === 'marketplace.json';
  }

  protected async validateSchemaExemptFile(filePath: string, content: string): Promise<void> {
    await this.executeRulesForCategory('Plugin', filePath, content);
  }

  protected async validateSemantics(
    filePath: string,
    _plugin: z.infer<typeof PluginManifestSchema>
  ): Promise<void> {
    // Read file content for rule execution
    const content = await this.readContent(filePath);

    // Execute ALL Plugin rules via category-based discovery
    // This includes: plugin.json validation, marketplace.json file references, and all other validations
    await this.executeRulesForCategory('Plugin', filePath, content);
  }
}

// Register validator with factory
ValidatorRegistry.register(
  {
    id: 'plugin',
    name: 'Plugin Validator',
    description: 'Validates Claude Code plugin manifests (plugin.json)',
    filePatterns: ['**/plugin.json', '**/.claude-plugin/marketplace.json'],
    enabled: true,
  },
  (options) => new PluginValidator(options)
);
