import { FileValidator, ValidationResult, BaseValidatorOptions } from './file-validator';
import { findAgentFiles } from '../utils/filesystem/files';
import { AgentFrontmatterWithRefinements } from '../schemas/agent-frontmatter.schema';
import { basename } from 'path';
import { validateSettingsHooks } from '../utils/validators/helpers';
import { ValidatorRegistry } from '../utils/validators/factory';

// Auto-register all rules
import '../rules';

/**
 * Options specific to Agents validator
 */
export interface AgentsValidatorOptions extends BaseValidatorOptions {
  /** Validate only a specific agent by name */
  agent?: string;
}

/**
 * Validates Claude Code agent files for structure and frontmatter.
 *
 * Agents are flat .md files (e.g., code-reviewer.md) in .claude/agents/ or agents/.
 * See https://code.claude.com/docs/en/sub-agents#write-subagent-files
 */
export class AgentsValidator extends FileValidator {
  private basePath: string;
  private specificAgent?: string;

  constructor(options: AgentsValidatorOptions = {}) {
    super(options);
    this.basePath = options.path || process.cwd();
    this.specificAgent = options.agent;
  }

  async validate(): Promise<ValidationResult> {
    // Handle stdin mode. Without this the validator globs the filesystem and ignores the
    // content it was handed, so `lintText`/`--stdin` on an agent validated nothing at all.
    const virtualFile = this.getVirtualFile();
    if (virtualFile) {
      this.trackValidatedFiles([virtualFile.path]);
      this.markScanned([virtualFile.path]);
      await this.validateAgent(virtualFile.path);
      return this.getResult();
    }

    const agentFiles = await this.discoverFiles();
    this.trackValidatedFiles(agentFiles);

    if (agentFiles.length === 0) {
      this.markSkipped('no agent files');
      return this.getResult();
    }

    this.markScanned(agentFiles);

    for (const agentFile of agentFiles) {
      await this.validateAgent(agentFile);
    }

    return this.getResult();
  }

  protected async findFilesToValidate(): Promise<string[]> {
    const allAgentFiles = await findAgentFiles(this.basePath);

    if (this.specificAgent) {
      return allAgentFiles.filter((file) => basename(file, '.md') === this.specificAgent);
    }

    return this.scopeToChangedFiles(allAgentFiles);
  }

  private async validateAgent(filePath: string): Promise<void> {
    // Read content
    const content = await this.readContent(filePath);

    await this.validateMarkdown(
      'Agents',
      filePath,
      content,
      AgentFrontmatterWithRefinements,
      'agent',
      (data) => {
        if (!data.hooks) return;
        for (const issue of validateSettingsHooks(data.hooks)) {
          this.report(issue.message, filePath, undefined, issue.ruleId);
        }
      }
    );
  }
}

// Register validator with factory
ValidatorRegistry.register(
  {
    id: 'agents',
    name: 'Agents Validator',
    description: 'Validates Claude Code agent files for structure and frontmatter',
    filePatterns: ['**/.claude/agents/*.md', 'agents/*.md'],
    enabled: true,
  },
  (options) => new AgentsValidator(options)
);
