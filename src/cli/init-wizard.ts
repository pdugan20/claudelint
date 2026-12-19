/**
 * Interactive Init Wizard
 *
 * Guides users through setting up claudelint configuration.
 */

import inquirer from 'inquirer';
import {
  existsSync,
  lstatSync,
  mkdirSync,
  writeFileSync,
  readFileSync,
  renameSync,
  rmSync,
} from 'fs';
import { join } from 'path';
import chalk from 'chalk';
import { ClaudeLintConfig } from '../utils/config/types';
import { RuleSeverity } from '../types/rule';
import { RuleRegistry } from '../utils/rules/registry';
import { logger } from './utils/logger';
import {
  isShellCheckAvailable,
  getShellCheckInstallMessage,
  getShellCheckVersion,
} from './utils/system-tools';
import { INIT_DETECTION_PATHS } from '../utils/filesystem/patterns';

interface ProjectInfo {
  hasClaudeDir: boolean;
  hasSkills: boolean;
  hasSettings: boolean;
  hasHooks: boolean;
  hasAgents: boolean;
  hasOutputStyles: boolean;
  hasCommands: boolean;
  hasMCP: boolean;
  hasPlugin: boolean;
  hasCLAUDEmd: boolean;
  hasPackageJson: boolean;
  hasCodexFiles: boolean;
}

interface ToolInfo {
  hasShellCheck: boolean;
  shellCheckVersion: string | null;
  hasPrettier: boolean;
  hasMarkdownlint: boolean;
}

interface WizardAnswers {
  configStyle: 'recommended' | 'strict' | 'all' | 'manual';
  ignorePatterns?: string[];
  customIgnorePattern?: string;
  outputFormat?: 'stylish' | 'json' | 'compact' | 'sarif';
  addNpmScripts?: boolean;
  setupHooks?: boolean;
}

export class InitWizard {
  private cwd: string;
  private force: boolean = false;

  constructor(cwd: string = process.cwd()) {
    this.cwd = cwd;
  }

  /**
   * Run the init wizard
   */
  async run(
    options: { yes?: boolean; force?: boolean; hooks?: boolean; preset?: string } = {}
  ): Promise<void> {
    logger.section('Welcome to claudelint configuration wizard!');

    this.force = options.force ?? false;

    // Detect project structure
    const projectInfo = this.detectProject();
    this.displayProjectInfo(projectInfo);

    // Detect available tools
    const toolInfo = this.detectOptionalTools();
    this.displayToolInfo(toolInfo);

    // --hooks --yes without --preset: hooks-only mode (skip config/ignore/scripts)
    if (options.yes && options.hooks && !options.preset) {
      this.writeHooksFile();
      return;
    }

    // Use defaults if --yes flag
    if (options.yes) {
      const validPresets = ['recommended', 'strict', 'all'] as const;
      const preset = validPresets.includes(options.preset as (typeof validPresets)[number])
        ? (options.preset as 'recommended' | 'strict' | 'all')
        : 'recommended';
      logger.info(`Using ${preset} preset (--yes flag)...`);
      this.createPresetConfig(preset, projectInfo);
      if (options.hooks) {
        this.writeHooksFile();
      }
      logger.success('Configuration created successfully!');
      this.displayNextSteps();
      return;
    }

    // Interactive prompts
    const answers = await this.promptConfiguration(projectInfo, !!options.hooks);

    // Generate files
    this.generateConfig(answers, projectInfo);

    // Create hooks if requested via prompt or --hooks flag
    if (answers.setupHooks || options.hooks) {
      this.writeHooksFile();
    }

    logger.newline();
    logger.success('Configuration created successfully!');
    this.displayNextSteps();
  }

  /**
   * Detect existing project files
   */
  private detectProject(): ProjectInfo {
    return {
      hasClaudeDir: existsSync(join(this.cwd, INIT_DETECTION_PATHS.claudeDir)),
      hasSkills:
        existsSync(join(this.cwd, INIT_DETECTION_PATHS.skills)) ||
        existsSync(join(this.cwd, INIT_DETECTION_PATHS.agentsSkills)),
      hasSettings: existsSync(join(this.cwd, INIT_DETECTION_PATHS.settings)),
      hasHooks: existsSync(join(this.cwd, INIT_DETECTION_PATHS.hooks)),
      hasAgents: existsSync(join(this.cwd, INIT_DETECTION_PATHS.agents)),
      hasOutputStyles: existsSync(join(this.cwd, INIT_DETECTION_PATHS.outputStyles)),
      hasCommands: existsSync(join(this.cwd, INIT_DETECTION_PATHS.commands)),
      hasMCP: existsSync(join(this.cwd, INIT_DETECTION_PATHS.mcp)),
      hasPlugin: existsSync(join(this.cwd, INIT_DETECTION_PATHS.plugin)),
      hasCLAUDEmd: existsSync(join(this.cwd, INIT_DETECTION_PATHS.claudeMd)),
      hasPackageJson: existsSync(join(this.cwd, INIT_DETECTION_PATHS.packageJson)),
      hasCodexFiles: [
        INIT_DETECTION_PATHS.codexDir,
        INIT_DETECTION_PATHS.codexPlugin,
        INIT_DETECTION_PATHS.agentsDir,
        INIT_DETECTION_PATHS.agentsMd,
      ].some((path) => existsSync(join(this.cwd, path))),
    };
  }

  /**
   * Display detected project information
   */
  private displayProjectInfo(info: ProjectInfo): void {
    logger.log(chalk.bold('Detected project structure:'));
    logger.detail(`${info.hasCLAUDEmd ? chalk.green('[YES]') : chalk.gray('[NO]')} CLAUDE.md`);
    logger.detail(
      `${info.hasClaudeDir ? chalk.green('[YES]') : chalk.gray('[NO]')} .claude/ directory`
    );
    logger.detail(`${info.hasSkills ? chalk.green('[YES]') : chalk.gray('[NO]')} Skills`);
    logger.detail(`${info.hasSettings ? chalk.green('[YES]') : chalk.gray('[NO]')} Settings`);
    logger.detail(`${info.hasHooks ? chalk.green('[YES]') : chalk.gray('[NO]')} Hooks`);
    logger.detail(`${info.hasAgents ? chalk.green('[YES]') : chalk.gray('[NO]')} Agents`);
    logger.detail(
      `${info.hasOutputStyles ? chalk.green('[YES]') : chalk.gray('[NO]')} Output styles`
    );
    logger.detail(`${info.hasCommands ? chalk.green('[YES]') : chalk.gray('[NO]')} Commands`);
    logger.detail(`${info.hasMCP ? chalk.green('[YES]') : chalk.gray('[NO]')} MCP servers`);
    logger.detail(`${info.hasPlugin ? chalk.green('[YES]') : chalk.gray('[NO]')} Plugin manifest`);
    logger.detail(
      `${info.hasCodexFiles ? chalk.green('[YES]') : chalk.gray('[NO]')} Codex files (.codex/, .codex-plugin/, .agents/ or AGENTS.md)`
    );
    logger.newline();
  }

  /**
   * Detect available formatting and linting tools
   */
  private detectOptionalTools(): ToolInfo {
    return {
      hasShellCheck: isShellCheckAvailable(),
      shellCheckVersion: getShellCheckVersion(),
      hasPrettier: true, // Bundled with claudelint
      hasMarkdownlint: true, // Bundled with claudelint
    };
  }

  /**
   * Display detected tool information
   */
  private displayToolInfo(tools: ToolInfo): void {
    logger.log(chalk.bold('Available tools:'));
    logger.log(chalk.dim('Bundled (automatic):'));
    logger.detail(`${chalk.green('[YES]')} Prettier - Code formatting`);
    logger.detail(`${chalk.green('[YES]')} Markdownlint - Markdown linting`);
    logger.newline();
    logger.log(chalk.dim('Optional (system binaries):'));
    if (tools.hasShellCheck) {
      logger.detail(
        `${chalk.green('[YES]')} ShellCheck ${tools.shellCheckVersion ? `v${tools.shellCheckVersion}` : ''} - Shell script linting`
      );
    } else {
      logger.detail(`${chalk.gray('[NO]')} ShellCheck - Shell script linting`);
      logger.detail(`  ${chalk.dim(getShellCheckInstallMessage())}`);
    }
    logger.newline();
  }

  /**
   * Prompt user for configuration choices
   */
  private async promptConfiguration(info: ProjectInfo, hooksFlag: boolean): Promise<WizardAnswers> {
    const answers = await inquirer.prompt([
      {
        type: 'select',
        name: 'configStyle',
        message: 'Which configuration would you like to start with?',
        choices: [
          {
            name: 'Recommended (curated rules for most projects)',
            value: 'recommended',
          },
          {
            name: 'Strict (recommended + additional quality rules)',
            value: 'strict',
          },
          {
            name: 'All rules (everything enabled)',
            value: 'all',
          },
          {
            name: 'Manual (start from scratch)',
            value: 'manual',
          },
        ],
        default: 'recommended',
      },
      {
        type: 'checkbox',
        name: 'ignorePatterns',
        message: 'Additional patterns to ignore:',
        choices: [
          { name: 'coverage/', value: 'coverage/', checked: true },
          { name: 'dist/', value: 'dist/', checked: true },
          { name: 'build/', value: 'build/', checked: true },
          { name: '*.log', value: '*.log', checked: true },
          { name: 'Custom pattern...', value: '__custom__' },
        ],
        when: (answers: Partial<WizardAnswers>) => answers.configStyle === 'manual',
      },
      {
        type: 'input',
        name: 'customIgnorePattern',
        message: 'Enter custom ignore pattern:',
        when: (answers: Partial<WizardAnswers>) =>
          answers.ignorePatterns && answers.ignorePatterns.includes('__custom__'),
      },
      {
        type: 'select',
        name: 'outputFormat',
        message: 'Default output format:',
        choices: ['stylish', 'compact', 'json'],
        default: 'stylish',
        when: (answers: Partial<WizardAnswers>) => answers.configStyle === 'manual',
      },
      {
        type: 'confirm',
        name: 'addNpmScripts',
        message: 'Add npm scripts to package.json?',
        default: info.hasPackageJson,
        when: (_answers: Partial<WizardAnswers>) => info.hasPackageJson,
      },
      {
        type: 'confirm',
        name: 'setupHooks',
        message: 'Run built-in rules when Claude Code starts?',
        default: false,
        when: !hooksFlag,
      },
    ]);

    return answers;
  }

  /**
   * Build rules object from registry: recommended rules use their default severity, others are 'off'
   */
  private buildRulesFromRegistry(): Record<string, RuleSeverity> {
    const allRules = RuleRegistry.getAll();
    const rules: Record<string, RuleSeverity> = {};

    for (const meta of allRules) {
      if (meta.docs?.recommended) {
        rules[meta.id] = meta.severity;
      } else {
        rules[meta.id] = 'off';
      }
    }

    return rules;
  }

  /**
   * Create configuration using a built-in preset
   */
  private createPresetConfig(preset: 'recommended' | 'strict' | 'all', info: ProjectInfo): void {
    const config: ClaudeLintConfig = {
      extends: `claudelint:${preset}`,
      ...this.targetsFor(info),
    };

    this.writeConfig(config);
    this.writeIgnoreFile([]);

    if (info.hasPackageJson) {
      this.addNpmScripts();
    }
  }

  /**
   * Generate configuration files from answers
   */
  private generateConfig(answers: WizardAnswers, info: ProjectInfo): void {
    let config: ClaudeLintConfig;

    if (
      answers.configStyle === 'recommended' ||
      answers.configStyle === 'strict' ||
      answers.configStyle === 'all'
    ) {
      config = {
        extends: `claudelint:${answers.configStyle}`,
        ...this.targetsFor(info),
      };
    } else {
      // Manual: inline all rules with recommended on, others off
      config = {
        rules: this.buildRulesFromRegistry(),
        output: {
          format: answers.outputFormat || 'stylish',
          verbose: false,
        },
        ...this.targetsFor(info),
      };
    }

    this.writeConfig(config);

    // Build ignore patterns
    let ignorePatterns: string[] = [];
    if (answers.ignorePatterns) {
      ignorePatterns = answers.ignorePatterns.filter((p: string) => p !== '__custom__');
      if (answers.customIgnorePattern) {
        ignorePatterns.push(answers.customIgnorePattern);
      }
    }

    this.writeIgnoreFile(ignorePatterns);

    // Add npm scripts if requested
    if (answers.addNpmScripts) {
      this.addNpmScripts();
    }
  }

  /**
   * Target Codex as well as Claude Code when the project has Codex files. Without them the
   * targets option is left out, which means Claude Code only.
   */
  private targetsFor(info: ProjectInfo): Pick<ClaudeLintConfig, 'targets'> {
    return info.hasCodexFiles ? { targets: ['claude-code', 'codex'] } : {};
  }

  /**
   * Write .claudelintrc.json
   */
  private writeConfig(config: ClaudeLintConfig): void {
    const configPath = join(this.cwd, '.claudelintrc.json');

    if (existsSync(configPath) && !this.force) {
      logger.newline();
      logger.warn('.claudelintrc.json already exists, skipping... (use --force to overwrite)');
      return;
    }

    const verb = existsSync(configPath) ? 'Overwrote' : 'Created';
    writeFileSync(configPath, JSON.stringify(config, null, 2) + '\n', 'utf-8');
    logger.success(`${verb} .claudelintrc.json`);
  }

  /**
   * Write .claudelintignore
   */
  private writeIgnoreFile(additionalPatterns: string[]): void {
    const ignorePath = join(this.cwd, '.claudelintignore');

    if (existsSync(ignorePath)) {
      logger.warn('.claudelintignore already exists, skipping...');
      return;
    }

    const defaultPatterns = [
      '# Dependencies',
      'node_modules/',
      'vendor/',
      '',
      '# Build outputs',
      'dist/',
      'build/',
      '',
      '# Testing',
      'coverage/',
      '*.log',
    ];

    if (additionalPatterns.length > 0) {
      defaultPatterns.push('', '# Custom patterns', ...additionalPatterns);
    }

    writeFileSync(ignorePath, defaultPatterns.join('\n') + '\n', 'utf-8');
    logger.success('Created .claudelintignore');
  }

  /**
   * Add npm scripts to package.json
   */
  private addNpmScripts(): void {
    const pkgPath = join(this.cwd, 'package.json');

    try {
      const pkg = JSON.parse(readFileSync(pkgPath, 'utf-8')) as {
        scripts?: Record<string, string>;
      };

      if (!pkg.scripts) {
        pkg.scripts = {};
      }

      // Add scripts if they don't exist
      const scriptsToAdd: Record<string, string> = {
        'lint:claude': 'claudelint check-all',
        'lint:claude:fix': 'claudelint format --fix',
      };

      let added = false;
      for (const [name, script] of Object.entries(scriptsToAdd)) {
        if (!pkg.scripts[name]) {
          pkg.scripts[name] = script;
          added = true;
        }
      }

      if (added) {
        writeFileSync(pkgPath, JSON.stringify(pkg, null, 2) + '\n', 'utf-8');
        logger.success('Added npm scripts to package.json');
      } else {
        logger.warn('npm scripts already exist, skipping...');
      }
    } catch (error) {
      logger.error(`Failed to update package.json: ${String(error)}`);
    }
  }

  /** Add a project hook without taking ownership of the user's other Claude settings. */
  private writeHooksFile(): void {
    const dir = join(this.cwd, '.claude');
    const path = join(this.cwd, INIT_DETECTION_PATHS.settings);
    const existing = lstatSync(path, { throwIfNoEntry: false });
    if (
      lstatSync(dir, { throwIfNoEntry: false })?.isSymbolicLink() ||
      (existing && !existing.isFile())
    ) {
      throw new Error(
        'Add the hook manually. .claude/settings.json must be a regular project file.'
      );
    }
    const isObject = (value: unknown): value is Record<string, unknown> =>
      typeof value === 'object' && value !== null && !Array.isArray(value);
    const settings: unknown = existing ? JSON.parse(readFileSync(path, 'utf8')) : {};
    const invalid =
      'Cannot merge the startup hook. Check hooks.SessionStart in .claude/settings.json.';
    if (!isObject(settings)) throw new Error(invalid);
    const hooks = settings.hooks === undefined ? {} : settings.hooks;
    if (!isObject(hooks)) throw new Error(invalid);
    const sessionStart = hooks.SessionStart === undefined ? [] : hooks.SessionStart;
    if (!Array.isArray(sessionStart)) throw new Error(invalid);
    const groups: unknown[] = sessionStart;
    const command = 'npx --no claudelint check-all --no-custom-rules --format compact';
    for (const group of groups) {
      if (!isObject(group) || !Array.isArray(group.hooks)) throw new Error(invalid);
      if (
        !group.matcher &&
        group.hooks.some(
          (hook: unknown) => isObject(hook) && hook.type === 'command' && hook.command === command
        )
      ) {
        logger.info('The claudelint SessionStart hook is already in .claude/settings.json.');
        return;
      }
    }

    hooks.SessionStart = [...groups, { hooks: [{ type: 'command', command }] }];
    settings.hooks = hooks;
    mkdirSync(dir, { recursive: true });
    const temporary = `${path}.${process.pid}.tmp`;
    writeFileSync(temporary, JSON.stringify(settings, null, 2) + '\n', {
      flag: 'wx',
      mode: existing?.mode ?? 0o600,
    });
    try {
      renameSync(temporary, path);
    } finally {
      rmSync(temporary, { force: true });
    }
    logger.success(
      'Added a SessionStart hook to .claude/settings.json. Check /hooks in Claude Code.'
    );
  }

  /**
   * Check if .gitignore contains a pattern
   */
  private gitignoreContains(pattern: string): boolean {
    const gitignorePath = join(this.cwd, '.gitignore');
    if (!existsSync(gitignorePath)) return false;
    const content = readFileSync(gitignorePath, 'utf-8');
    return content.split('\n').some((line) => line.trim() === pattern);
  }

  /**
   * Display next steps
   */
  private displayNextSteps(): void {
    const ruleCount = RuleRegistry.getAll().length;

    // Remind about .gitignore if needed
    if (!this.gitignoreContains('.claudelint-cache/')) {
      logger.newline();
      logger.warn('Add .claudelint-cache/ to your .gitignore to avoid committing cached files');
      logger.newline();
    }

    logger.log(chalk.bold('Next steps:'));
    logger.newline();
    logger.detail(`1. Review .claudelintrc.json (${ruleCount} rules available)`);

    logger.detail('2. Check the active targets: npx claudelint print-config --format table');
    logger.detail('3. Run validation: npx claudelint check-all');
    logger.info('Setup for Claude Code and Codex: https://claudelint.com/guide/getting-started');
    logger.newline();
  }
}
