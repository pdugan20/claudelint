/**
 * Interactive Init Wizard
 *
 * Guides users through setting up claudelint configuration.
 */

import inquirer from 'inquirer';
import { existsSync, lstatSync, readFileSync } from 'fs';
import { FileChange, writeChanges } from '../utils/filesystem/write';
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

interface SetupFile extends FileChange {
  message: string;
}

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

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
    const preset = options.preset ?? 'recommended';
    if (preset !== 'recommended' && preset !== 'strict' && preset !== 'all') {
      throw new Error(`Unknown preset: ${preset}`);
    }

    // Detect project structure
    const projectInfo = this.detectProject();
    this.displayProjectInfo(projectInfo);

    // Detect available tools
    const toolInfo = this.detectOptionalTools();
    this.displayToolInfo(toolInfo);

    const changes: SetupFile[] = [];
    const hooksOnly = options.yes && options.hooks && !options.preset;
    let hooks = options.hooks;
    if (!hooksOnly) {
      let answers: WizardAnswers;
      if (options.yes) {
        logger.info(`Using ${preset} preset (--yes flag)...`);
        answers = { configStyle: preset, addNpmScripts: projectInfo.hasPackageJson };
      } else {
        answers = await this.promptConfiguration(projectInfo, !!options.hooks);
      }
      this.generateConfig(answers, projectInfo, changes);
      hooks ||= answers.setupHooks;
    }
    if (hooks) this.planHooks(changes);

    // All selected documents have parsed successfully. Stage writes together before
    // replacing the first original, and only announce success after they have landed.
    writeChanges(changes);
    for (const change of changes) logger.success(change.message);
    if (!hooksOnly) {
      logger.newline();
      logger.success('Configuration created successfully!');
      this.displayNextSteps();
    }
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

  private generateConfig(answers: WizardAnswers, info: ProjectInfo, changes: SetupFile[]): void {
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

    this.planConfig(config, changes);

    // Build ignore patterns
    let ignorePatterns: string[] = [];
    if (answers.ignorePatterns) {
      ignorePatterns = answers.ignorePatterns.filter((p: string) => p !== '__custom__');
      if (answers.customIgnorePattern) {
        ignorePatterns.push(answers.customIgnorePattern);
      }
    }

    this.planIgnoreFile(ignorePatterns, changes);

    // Add npm scripts if requested
    if (answers.addNpmScripts) {
      this.planNpmScripts(changes);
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
  private planConfig(config: ClaudeLintConfig, changes: SetupFile[]): void {
    const configPath = join(this.cwd, '.claudelintrc.json');

    if (existsSync(configPath) && !this.force) {
      logger.newline();
      logger.warn('.claudelintrc.json already exists, skipping... (use --force to overwrite)');
      return;
    }

    const source = existsSync(configPath) ? readFileSync(configPath, 'utf8') : null;
    changes.push({
      path: configPath,
      source,
      output: JSON.stringify(config, null, 2) + '\n',
      message: `${source === null ? 'Created' : 'Overwrote'} .claudelintrc.json`,
    });
  }

  /**
   * Write .claudelintignore
   */
  private planIgnoreFile(additionalPatterns: string[], changes: SetupFile[]): void {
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

    changes.push({
      path: ignorePath,
      source: null,
      output: defaultPatterns.join('\n') + '\n',
      message: 'Created .claudelintignore',
    });
  }

  /**
   * Add npm scripts to package.json
   */
  private planNpmScripts(changes: SetupFile[]): void {
    const pkgPath = join(this.cwd, 'package.json');
    try {
      const source = readFileSync(pkgPath, 'utf8');
      const pkg: unknown = JSON.parse(source);
      if (!isObject(pkg)) throw new Error('Expected a package object');
      const scripts = pkg.scripts === undefined ? {} : pkg.scripts;
      if (!isObject(scripts)) throw new Error('Expected a scripts object');
      pkg.scripts = scripts;
      // Preserve existing commands, including intentionally empty scripts.
      const scriptsToAdd: Record<string, string> = {
        'lint:claude': 'claudelint check-all',
        'lint:claude:fix': 'claudelint format --fix',
      };

      let added = false;
      for (const [name, script] of Object.entries(scriptsToAdd)) {
        if (!(name in scripts)) {
          scripts[name] = script;
          added = true;
        }
      }

      if (added) {
        changes.push({
          path: pkgPath,
          source,
          output: JSON.stringify(pkg, null, 2) + '\n',
          message: 'Added npm scripts to package.json',
        });
      } else {
        logger.warn('npm scripts already exist, skipping...');
      }
    } catch (error) {
      throw new Error(`Failed to update package.json: ${String(error)}`, { cause: error });
    }
  }

  /** Add a project hook without taking ownership of the user's other Claude settings. */
  private planHooks(changes: SetupFile[]): void {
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
    const source = existing ? readFileSync(path, 'utf8') : null;
    const settings: unknown = source === null ? {} : JSON.parse(source);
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
    changes.push({
      createParent: true,
      path,
      source,
      output: JSON.stringify(settings, null, 2) + '\n',
      mode: 0o600,
      message: 'Added a SessionStart hook to .claude/settings.json. Check /hooks in Claude Code.',
    });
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

    logger.detail('2. Check the active targets: npx --no claudelint print-config --format table');
    logger.detail('3. Run validation: npx --no claudelint check-all');
    logger.info('Setup for Claude Code and Codex: https://claudelint.com/guide/getting-started');
    logger.newline();
  }
}
