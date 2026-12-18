import { SchemaValidator, SchemaValidatorOptions } from './schema-validator';
import { findMcpFiles } from '../utils/filesystem/files';
import { z } from 'zod';
import { MCPConfigSchema } from './schemas';
import { ValidatorRegistry } from '../utils/validators/factory';
import { parse as parseToml } from 'smol-toml';
import { isCodexConfigPath } from '../schemas/codex-config.schema';
import { RuleRegistry } from '../utils/rules/registry';

// Auto-register all rules
import '../rules';

/** MCP rules for the servers in a Codex config.toml. The other MCP rules model .mcp.json. */
const CODEX_CONFIG_RULES = new Set<string>([
  'mcp-codex-server-invalid',
  'mcp-codex-server-unknown-keys',
]);

/**
 * Options specific to MCP validator
 * Extends SchemaValidatorOptions with no additional options
 */
export type MCPValidatorOptions = SchemaValidatorOptions;

/**
 * Validates MCP (Model Context Protocol) server configuration files: Claude Code's .mcp.json
 * and the [mcp_servers] tables in Codex's .codex/config.toml.
 */
export class MCPValidator extends SchemaValidator<typeof MCPConfigSchema> {
  protected findConfigFiles(basePath: string): Promise<string[]> {
    return findMcpFiles(basePath);
  }

  protected getSchema(): typeof MCPConfigSchema {
    return MCPConfigSchema;
  }

  protected getNoFilesMessage(): string {
    return 'no .mcp.json';
  }

  protected parseContent(filePath: string, content: string): unknown {
    return isCodexConfigPath(filePath) ? parseToml(content) : JSON.parse(content);
  }

  protected syntaxName(filePath: string): string {
    return isCodexConfigPath(filePath) ? 'TOML' : 'JSON';
  }

  /** A Codex config.toml isn't an .mcp.json, so it skips MCPConfigSchema and those rules. */
  protected isSchemaExempt(filePath: string): boolean {
    return isCodexConfigPath(filePath);
  }

  protected async validateSchemaExemptFile(filePath: string, content: string): Promise<void> {
    for (const rule of RuleRegistry.getRulesByCategory('MCP')) {
      if (CODEX_CONFIG_RULES.has(rule.meta.id)) {
        await this.executeRule(rule, filePath, content);
      }
    }
  }

  protected async validateSemantics(
    filePath: string,
    _config: z.infer<typeof MCPConfigSchema>
  ): Promise<void> {
    // Read file content for rule execution
    const content = await this.readContent(filePath);

    // Normalize flat format to wrapped format for rules
    // Rules always expect { "mcpServers": { ... } } format
    const normalizedContent = this.normalizeContent(content);

    // Execute ALL MCP rules via category-based discovery
    // All validation logic is in rule files under src/rules/mcp/
    await this.executeRulesForCategory('MCP', filePath, normalizedContent);
  }

  /**
   * Normalize MCP config content to wrapped format
   * Flat format: { "serverName": { ... } }
   * Wrapped format: { "mcpServers": { "serverName": { ... } } }
   */
  private normalizeContent(content: string): string {
    try {
      const parsed: unknown = JSON.parse(content);
      if (
        parsed &&
        typeof parsed === 'object' &&
        !Array.isArray(parsed) &&
        !('mcpServers' in parsed)
      ) {
        // Flat format - wrap for rules
        return JSON.stringify({ mcpServers: parsed });
      }
      return content;
    } catch {
      return content;
    }
  }
}

// Register validator with factory
ValidatorRegistry.register(
  {
    id: 'mcp',
    name: 'MCP Validator',
    description: 'Validates MCP (Model Context Protocol) server configuration files',
    filePatterns: ['**/.mcp.json', '**/.codex/config.toml'],
    enabled: true,
  },
  (options) => new MCPValidator(options)
);
