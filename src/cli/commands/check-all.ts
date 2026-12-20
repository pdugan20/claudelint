/**
 * check-all command - Run all validators
 *
 * This is the most comprehensive command that runs all enabled validators in parallel
 */

import { Command } from 'commander';
import { RuleRegistry } from '../../utils/rules/registry';
import { readStdin } from '../utils/stdin-reader';
import { loadProjectRules, validateProject } from '../utils/check-project';
import { writeFileSync } from 'fs';
import { Reporter } from '../../utils/reporting/reporting';
import type { ClaudeLintConfig } from '../../utils/config/types';
import { ImportDocuments } from '../../utils/filesystem/imports';
import { createConfigLoader } from '../../utils/config/extends';
import { ConfigError } from '../../utils/config/resolver';
import { loadConfig, validateLoadedConfig } from '../utils/config-loader';
import { buildReporterOptions } from '../utils/reporter-options';
import { Fixer } from '../../utils/rules/fixer';
import { logger } from '../utils/logger';
import { resolveExitCode } from '../utils/exit-code';
import { detectWorkspace, indexNestedPackages } from '../../utils/workspace/detector';
import { basename, relative as pathRelative, resolve, sep } from 'path';
import { CheckAllOptions } from '../types';
import {
  addCommonOptions,
  applyWorkingDirectory,
  addOutputOptions,
  addEnforcementOptions,
  addCacheOptions,
  addFixOptions,
  addFileSelectionOptions,
  addWorkspaceOptions,
} from '../utils/option-builders';

interface Projects {
  root: string;
  packages?: string[];
  workspaceRoot?: string;
  workspacePackages?: string[];
}

async function selectProjects(options: CheckAllOptions): Promise<Projects> {
  const cwd = process.cwd();
  if (!options.workspace && !options.workspaces) return { root: cwd };
  if (options.workspace && options.workspaces)
    throw new Error('Choose --workspace or --workspaces.');
  if (options.stdin && options.workspaces)
    throw new Error('Select one --workspace when using --stdin.');
  const workspace = await detectWorkspace(cwd, true);
  if (!workspace)
    throw new Error(
      'No workspace detected in current directory or parent directories. Use pnpm-workspace.yaml or package.json workspaces.'
    );
  if (options.workspace) {
    const selector = options.workspace.split(sep).join('/');
    const byPath = selector.includes('/') || selector === '.';
    const requested = byPath ? resolve(workspace.root, selector) : selector;
    const matches = workspace.packages.filter(
      (pkg) => (byPath ? pkg : basename(pkg)) === requested
    );
    if (matches.length !== 1) {
      const candidates = matches.length ? matches : workspace.packages;
      const message = matches.length
        ? `Ambiguous workspace name: ${selector}. Use a workspace-relative path.`
        : `Workspace package not found: ${selector}`;
      const paths = candidates.map((pkg) => {
        const path = pathRelative(workspace.root, pkg).split(sep).join('/');
        return path ? `- ./${path}` : '- .';
      });
      throw new Error(`${message}\nAvailable packages:\n${paths.join('\n')}`);
    }
    const [root] = matches;
    logger.info(`Validating workspace package: ${options.workspace}`);
    return { root, workspaceRoot: workspace.root, workspacePackages: workspace.packages };
  }
  logger.info(`Validating ${workspace.packages.length} workspace packages`);
  return { root: workspace.root, packages: workspace.packages, workspaceRoot: workspace.root };
}

/** Resolve each package before discovery. The workspace root supplies aggregate output defaults. */
async function runChecks(
  options: CheckAllOptions,
  projects: Projects,
  config: ClaudeLintConfig,
  readConfig: ReturnType<typeof createConfigLoader>,
  changedFiles?: string[]
) {
  const { root, packages, workspaceRoot } = projects;
  const inheritedRules =
    workspaceRoot && workspaceRoot !== root
      ? await loadProjectRules(workspaceRoot, options)
      : false;
  const rootRules = await loadProjectRules(root, options);
  const nestedPackages = indexNestedPackages(packages ?? projects.workspacePackages ?? []);
  const workspaceConfig =
    workspaceRoot && workspaceRoot !== root
      ? loadConfig({ ...options, projectRoot: workspaceRoot }, readConfig)
      : config;
  // An explicit config can refer to rules declared by the package itself.
  if (!packages?.length || !options.config) {
    validateLoadedConfig(config, packages?.length ? { ...options, rule: undefined } : options);
  }
  const reporter = new Reporter({
    ...buildReporterOptions(options, config),
    captureOutput: !!options.outputFile,
  });
  const stdin = options.stdin
    ? {
        stdinFilename: options.stdinFilename || 'stdin',
        stdinContent: await readStdin(),
      }
    : undefined;
  const results: Awaited<ReturnType<typeof validateProject>> = [];
  const failedPackages: string[] = [];
  for (const projectRoot of packages ?? [root]) {
    const group = await RuleRegistry.withLocalRules(async () => {
      let projectConfig = config;
      let packageRules = false;
      if (packages && projectRoot !== root) {
        packageRules = await loadProjectRules(projectRoot, options);
        projectConfig = loadConfig({ ...options, projectRoot }, readConfig);
      }
      if (packages) validateLoadedConfig(projectConfig, options);
      const checks = await validateProject({
        projectRoot,
        config: projectConfig,
        hasCustomRules: inheritedRules || rootRules || packageRules,
        workspaceIgnore: workspaceRoot
          ? {
              root: workspaceRoot,
              ignorePatterns: workspaceConfig.ignorePatterns,
              nestedRoots: nestedPackages.get(projectRoot),
            }
          : undefined,
        options,
        changedFiles,
        stdin,
        reporter,
      });
      return { checks, projectConfig };
    });
    if (packages) {
      const name = pathRelative(root, projectRoot) || '.';
      if (!reporter.isMachineFormat()) logger.section(`Package: ${name}`);
      const totalErrors = group.checks.reduce((n, r) => n + r.result.errors.length, 0);
      const totalWarnings = group.checks.reduce((n, r) => n + r.result.warnings.length, 0);
      if (
        resolveExitCode({
          totalErrors,
          totalWarnings,
          maxWarnings: options.maxWarnings ?? group.projectConfig.maxWarnings,
          warningsAsErrors: options.warningsAsErrors,
          strict: options.strict,
          hasDeprecatedRules:
            options.errorOnDeprecated &&
            group.checks.some((r) => r.result.deprecatedRulesUsed?.length),
        })
      )
        failedPackages.push(name);
      results.push(...group.checks.map((check) => ({ ...check, name: `${name}: ${check.name}` })));
    } else results.push(...group.checks);
  }
  return { reporter, results, failedPackages };
}

/**
 * Register the check-all command
 *
 * @param program - Commander program instance
 */
export function registerCheckAllCommand(program: Command): void {
  const cmd = program
    .command('check-all', { isDefault: true })
    .description('Run all validators (supports monorepo workspaces)');

  // Register option groups (order determines --help display order)
  addCommonOptions(cmd);
  addOutputOptions(cmd);
  addEnforcementOptions(cmd);
  addCacheOptions(cmd);
  addFixOptions(cmd);
  addFileSelectionOptions(cmd);
  addWorkspaceOptions(cmd);
  cmd.option('--no-custom-rules', 'Skip project rule modules and bypass the validation cache');

  cmd.action(async (options: CheckAllOptions) => {
    const startTime = Date.now();

    // Register signal handlers for clean exit
    const handleSignal = (signal: string) => {
      logger.newline();
      logger.info(`Received ${signal}, stopping...`);
      process.exit(130);
    };
    process.on('SIGINT', () => handleSignal('SIGINT'));
    process.on('SIGTERM', () => handleSignal('SIGTERM'));

    let writingReport = false;
    let config: ClaudeLintConfig | undefined;
    try {
      applyWorkingDirectory(options.cwd);
      const projects = await selectProjects(options);
      // Keep the requested output format available if file selection or a package fails.
      const readConfig = createConfigLoader();
      config = loadConfig({ ...options, projectRoot: projects.root }, readConfig);
      options.verbose ??= config.output?.verbose;
      // Resolve VCS-aware file selection (--changed, --since)
      let changedFiles: string[] | undefined;
      if (options.changed || options.since) {
        const { getChangedFiles, getFilesSince } = await import('../utils/git-diff.js');
        const files = options.since ? getFilesSince(options.since) : getChangedFiles();

        if (files === null) {
          throw new Error('Not in a git repository. --changed and --since require git.');
        }

        changedFiles = files;
        if (options.verbose) {
          logger.info(`VCS filter: ${changedFiles.length} changed file(s)`);
        }

        if (!changedFiles.length) logger.success('No changed files to check.');
      }
      const activeConfig = config;
      const { reporter, results, failedPackages } = await new ImportDocuments().run(() =>
        runChecks(options, projects, activeConfig, readConfig, changedFiles)
      );
      let totalErrors = 0;
      let totalWarnings = 0;
      const scannedFiles = new Set<string>();
      const activeCategories: string[] = [];
      const activeTimings: Record<string, number> = {};
      let fixableCount = 0;

      for (let i = 0; i < results.length; i++) {
        const { result, duration } = results[i];
        const validatorId = results[i].id;

        totalErrors += result.errors.length;
        totalWarnings += result.warnings.length;

        // Track scan metadata for summary line
        if (result.scanMetadata && !result.scanMetadata.skipped) {
          for (const file of result.scanMetadata.filesFound) scannedFiles.add(resolve(file));
          if (!Object.hasOwn(activeTimings, validatorId)) activeCategories.push(validatorId);
          activeTimings[validatorId] = (activeTimings[validatorId] ?? 0) + duration;
        }

        // Count fixable issues
        fixableCount += result.errors.filter((e) => e.autoFix).length;
        fixableCount += result.warnings.filter((w) => w.autoFix).length;
      }

      const totalFilesScanned = scannedFiles.size;

      // Verbose mode: show component status (active with files, skipped with reasons)
      const isMachine = reporter.isMachineFormat();
      if (options.verbose && !isMachine) {
        const cwd = process.cwd();
        logger.newline();

        // Active validators with file listings
        for (let i = 0; i < results.length; i++) {
          const { result } = results[i];
          const validatorId = results[i].id;
          const meta = result.scanMetadata;

          if (meta && !meta.skipped) {
            logger.log(
              `${validatorId} (${meta.filesScanned} file${meta.filesScanned === 1 ? '' : 's'})`
            );
            const isTestFile = (rel: string) =>
              rel.startsWith('tests/') || rel.includes('__temp__/') || rel.includes('fixtures/');

            const projectFiles: string[] = [];
            const testFiles: string[] = [];
            for (const file of meta.filesFound) {
              const rel = pathRelative(cwd, file) || file;
              if (isTestFile(rel)) {
                testFiles.push(rel);
              } else {
                projectFiles.push(rel);
              }
            }
            for (const rel of projectFiles) {
              logger.detail(rel);
            }
            if (testFiles.length > 0) {
              logger.detail(`... and ${testFiles.length} more in tests/`);
            }
            logger.newline();
          }
        }

        // Skipped validators with aligned columns
        const skipped: Array<{ id: string; reason: string }> = [];
        for (let i = 0; i < results.length; i++) {
          const { result } = results[i];
          const validatorId = results[i].id;
          const meta = result.scanMetadata;
          if (meta && meta.skipped) {
            skipped.push({ id: validatorId, reason: meta.skipReason || 'no files' });
          }
        }

        if (skipped.length > 0) {
          logger.log(`Skipped (${skipped.length}):`);
          const maxIdLen = Math.max(...skipped.map((s) => s.id.length));
          for (const { id, reason } of skipped) {
            logger.detail(`${id.padEnd(maxIdLen + 2)}${reason}`);
          }
          logger.newline();
        }
      }

      // Visual separator between discovery section and issues
      if (options.verbose && !isMachine && (totalErrors > 0 || totalWarnings > 0)) {
        logger.log('Problems:');
      }

      // Report all results with timing — enrich with validator IDs
      reporter.reportParallelResults(results);
      let fixesFailed = false;
      if (!options.stdin && (options.fix || options.fixDryRun)) {
        const fixer = new Fixer({
          dryRun: options.fixDryRun || false,
          fixType: options.fixType || 'all',
        });

        // Collect all fixes from validation results
        for (const { result } of results) {
          // Collect from errors
          for (const error of result.errors) {
            if (error.autoFix && (options.fixType === 'all' || options.fixType === 'errors')) {
              fixer.registerFix(error.autoFix);
            }
          }
          // Collect from warnings
          for (const warning of result.warnings) {
            if (warning.autoFix && (options.fixType === 'all' || options.fixType === 'warnings')) {
              fixer.registerFix(warning.autoFix);
            }
          }
        }

        const fixCount = fixer.getFixCount();
        if (fixCount > 0) {
          logger.newline();
          logger.info(`${options.fixDryRun ? '[Preview]' : '[Applying]'} ${fixCount} fixes...`);
          const fixResult = fixer.applyFixes();

          if (options.fixDryRun && fixResult.diff) {
            logger.newline();
            logger.log('Proposed changes:');
            logger.log(fixResult.diff);
          }

          logger.newline();
          logger.success(
            `${fixResult.fixesApplied} fixes ${options.fixDryRun ? 'would be' : ''} applied to ${fixResult.filesFixed} files`
          );

          if (fixResult.failedFixes.length > 0) {
            fixesFailed = true;
            logger.newline();
            logger.error(`${fixResult.failedFixes.length} fixes failed:`);
            for (const { fix, error } of fixResult.failedFixes) {
              logger.detail(`- ${fix.description}: ${error}`);
            }
          }

          if (!options.fixDryRun && fixResult.filesFixed > 0) {
            logger.newline();
            logger.info('Tip: Run validation again to check for remaining issues');
          }
        } else {
          logger.newline();
          logger.info('No auto-fixable issues found');
        }
      }

      // Overall summary
      const endTime = Date.now();
      const duration = endTime - startTime;

      if (!reporter.reportMachineResults()) {
        // Summary line
        const categoryStr =
          activeCategories.length > 0
            ? ` across ${activeCategories.length} ${activeCategories.length === 1 ? 'category' : 'categories'} (${activeCategories.join(', ')})`
            : '';
        const totalProblems = totalErrors + totalWarnings;

        logger.newline();
        if (totalProblems === 0) {
          logger.success(
            `Checked ${totalFilesScanned} file${totalFilesScanned === 1 ? '' : 's'}${categoryStr} in ${duration}ms. No problems found.`
          );
        } else {
          logger.log(
            `Checked ${totalFilesScanned} file${totalFilesScanned === 1 ? '' : 's'}${categoryStr} in ${duration}ms.`
          );
          logger.error(
            `${totalProblems} problem${totalProblems === 1 ? '' : 's'} (${totalErrors} error${totalErrors === 1 ? '' : 's'}, ${totalWarnings} warning${totalWarnings === 1 ? '' : 's'})`
          );
          if (fixableCount > 0) {
            logger.info(`${fixableCount} potentially fixable with --fix`);
          }

          // Explain mode footer: point to Tier 3 explain subcommand
          const explainFooter = reporter.getExplainFooter();
          if (explainFooter) {
            logger.log(explainFooter);
          }
        }

        // Timing breakdown (shown with --verbose or --timing)
        if (options.verbose || options.timing) {
          const timingEntries = Object.entries(activeTimings);
          if (timingEntries.length > 0) {
            const maxIdLen = Math.max(...timingEntries.map(([id]) => id.length));
            logger.newline();
            logger.log('Timing:');
            for (const [id, time] of timingEntries) {
              logger.detail(`${id.padEnd(maxIdLen + 2)}${time}ms`);
            }
          }
        }
      }

      // Check for deprecated rules (if errorOnDeprecated is enabled)
      if (projects.packages && !isMachine) {
        logger.section('Workspace Summary');
        logger.log(`Total packages: ${projects.packages.length}`);
        logger.log(`Failed packages: ${failedPackages.length}`);
        logger.log(`Total errors: ${totalErrors}`);
        logger.log(`Total warnings: ${totalWarnings}`);
        for (const name of failedPackages) logger.detail(`- ${name}`);
      }
      if (options.outputFile) {
        writingReport = true;
        const output = reporter.getFormattedOutputString();
        writeFileSync(options.outputFile, output ? output + '\n' : '', 'utf8');
        if (options.verbose) logger.info(`Results written to ${options.outputFile}`);
      }

      let hasDeprecatedRules = false;
      if (options.errorOnDeprecated) {
        for (const { result } of results) {
          if (result.deprecatedRulesUsed && result.deprecatedRulesUsed.length > 0) {
            hasDeprecatedRules = true;
            break;
          }
        }
      }

      // Check max warnings threshold
      const maxWarnings = options.maxWarnings ?? config.maxWarnings ?? -1;
      if (maxWarnings >= 0 && totalWarnings > maxWarnings) {
        logger.newline();
        logger.error(`Warning limit exceeded: ${totalWarnings} > ${maxWarnings}`);
        process.exitCode = 1;
        return;
      }

      // Handle empty input: when no files were found to check
      if (totalFilesScanned === 0 && totalErrors === 0 && totalWarnings === 0) {
        if (options.allowEmptyInput) {
          process.exitCode = 0;
          return;
        }
        // Without --allow-empty-input, warn the user (but still exit 0)
        if (!isMachine) {
          logger.info('No files found to check. Use --allow-empty-input to suppress this message.');
        }
      }

      // Write output to file if --output-file is specified
      if (hasDeprecatedRules) {
        logger.newline();
        logger.error('Deprecated rules detected (--error-on-deprecated)');
      }

      // Set exit code (use process.exitCode instead of process.exit to allow stdout to drain)
      process.exitCode =
        fixesFailed || failedPackages.length > 0
          ? 1
          : resolveExitCode({
              totalErrors,
              totalWarnings,
              hasDeprecatedRules,
              maxWarnings,
              strict: options.strict,
              warningsAsErrors: options.warningsAsErrors,
            });
    } catch (error: unknown) {
      process.exitCode = 2;
      const message = error instanceof Error ? error.message : String(error);
      logger.newline();
      logger.error(
        error instanceof ConfigError ? 'Configuration error:' : 'Fatal error during validation:'
      );
      logger.error(message);
      if (options.verbose && error instanceof Error && error.stack) logger.error(error.stack);
      if (options.outputFile && !writingReport) {
        const failed = new Reporter(buildReporterOptions(options, config));
        let output = message;
        if (failed.isMachineFormat()) {
          failed.report(
            { valid: false, errors: [{ severity: 'error', message }], warnings: [] },
            'check-all'
          );
          output = failed.getFormattedOutputString() ?? message;
        }
        writeFileSync(options.outputFile, output + '\n', 'utf8');
      }
    }
  });
}
