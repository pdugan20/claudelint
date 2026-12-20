/**
 * format command - Format Claude files with markdownlint, prettier, and shellcheck
 */

import { Command } from 'commander';
import { checkShellScripts } from '../utils/formatters/shellcheck';
import { logger } from '../utils/logger';
import { checkPrettier, formatPrettier } from '../utils/formatters/prettier';
import { checkMarkdownlint, fixMarkdownlint } from '../utils/formatters/markdownlint';
import { isShellCheckAvailable, getShellCheckInstallMessage } from '../utils/system-tools';
import { findAllFormattableFiles } from '../utils/format-files';
import { loadConfig } from '../utils/config-loader';

/**
 * Register the format command
 *
 * @param program - Commander program instance
 */
export function registerFormatCommand(program: Command): void {
  program
    .command('format')
    .description('Format Claude files with markdownlint, prettier, and shellcheck')
    .option('--check', 'Check formatting without making changes')
    .option('--fix', 'Fix formatting issues (default)')
    .option('--fix-dry-run', 'Preview what would be fixed without writing')
    .option('-v, --verbose', 'Verbose output')
    .option('-c, --config <path>', 'Path to configuration file')
    .option('--no-config', 'Disable configuration file loading')
    .action(
      async (options: {
        check?: boolean;
        fix?: boolean;
        fixDryRun?: boolean;
        verbose?: boolean;
        config?: string | false;
      }) => {
        const isDryRun = options.fixDryRun === true;
        const isCheck = options.check === true || isDryRun;
        const mode = isDryRun ? 'dry-run' : isCheck ? 'check' : 'fix';
        const verbose = options.verbose || false;

        logger.section(`Formatting Claude files (${mode} mode)`);

        // Discover files using centralized patterns. The config's instructionFiles and targets
        // options decide which AGENTS.md files are formatted, matching what the validator checks.
        const config = loadConfig({ config: options.config, verbose });
        const claudeFiles = await findAllFormattableFiles(process.cwd(), config);

        const allPrettierFiles = [
          ...claudeFiles.markdown,
          ...claudeFiles.json,
          ...claudeFiles.yaml,
        ];
        // Markdown files pass through both formatters. Count each path once per outcome.
        const checked = new Set(allPrettierFiles);
        const formatted = new Set<string>();
        const errorFiles = new Set<string>();
        let hasErrors = false;

        // 1. Markdownlint (Tier 1)
        try {
          logger.info('Running markdownlint on Claude markdown files...');

          const shouldFix = !isCheck;
          const result = shouldFix
            ? await fixMarkdownlint(claudeFiles.markdown)
            : await checkMarkdownlint(claudeFiles.markdown);

          if (verbose && result.filesWithErrors.length > 0) {
            for (const [file, errors] of Object.entries(result.errors)) {
              logger.detail(`${file}:`);
              errors.forEach((error) => logger.detail(`  ${error}`));
            }
          }

          if (shouldFix && result.filesFixed.length > 0) {
            result.filesFixed.forEach((file) => formatted.add(file));
            if (verbose) {
              logger.detail('Files fixed:');
              result.filesFixed.forEach((file) => logger.detail(`  ${file}`));
            }
          }

          if (result.passed) {
            logger.success('Markdownlint passed');
            logger.newline();
          } else {
            hasErrors = true;
            result.filesWithErrors.forEach((file) => errorFiles.add(file));
            logger.error(`Markdownlint found issues in ${result.filesWithErrors.length} file(s)`);
            logger.newline();
          }
        } catch (error) {
          hasErrors = true;
          logger.error(`Markdownlint check failed: ${String(error)}`);
          logger.newline();
        }

        // 2. Prettier (Tier 1)
        try {
          logger.info('Running prettier on Claude files...');
          const result = isCheck
            ? await checkPrettier(allPrettierFiles)
            : await formatPrettier(allPrettierFiles);

          if (verbose) {
            if (result.errors.length > 0) {
              logger.detail('Files with issues:');
              result.errors.forEach((file) => logger.detail(`  ${file}`));
            }
            if (result.formatted.length > 0 && !isCheck) {
              logger.detail('Files formatted:');
              result.formatted.forEach((file) => logger.detail(`  ${file}`));
            }
          }

          if (!isCheck) {
            result.formatted.forEach((file) => formatted.add(file));
          }

          if (result.passed) {
            logger.success('Prettier passed');
            logger.newline();
          } else {
            hasErrors = true;
            result.errors.forEach((file) => errorFiles.add(file));
            logger.error(`Prettier found issues in ${result.errors.length} file(s)`);
            logger.newline();
          }
        } catch (error) {
          hasErrors = true;
          logger.error(`Prettier check failed: ${String(error)}`);
          logger.newline();
        }

        // 3. ShellCheck (Optional - system binary)
        if (isShellCheckAvailable()) {
          logger.info('Running ShellCheck on shell scripts...');

          claudeFiles.shell.forEach((file) => checked.add(file));
          const problems = checkShellScripts(claudeFiles.shell);
          if (problems.size > 0) {
            hasErrors = true;
            logger.error(`ShellCheck found issues in ${problems.size} file(s)`);
            for (const [file, messages] of problems) {
              errorFiles.add(file);
              messages.forEach((message) => logger.detail(message));
            }
          } else if (claudeFiles.shell.length) {
            logger.success('ShellCheck passed');
          } else if (verbose) {
            logger.detail('No shell scripts found to check');
          }
          logger.newline();
        } else {
          logger.warn('ShellCheck not installed (optional)');
          logger.detail(getShellCheckInstallMessage());
          logger.detail('Shell scripts will skip linting');
          logger.newline();
        }

        // Summary
        logger.info(
          `${checked.size} file${checked.size === 1 ? '' : 's'} checked, ${formatted.size} formatted, ${errorFiles.size} with errors`
        );

        if (errorFiles.size > 0) {
          logger.newline();
          logger.info('Files with formatting errors:');
          errorFiles.forEach((file) => logger.detail(`  ${file}`));
        }

        if (hasErrors) {
          logger.newline();
          if (isCheck) {
            logger.error('Formatting check failed.');
          } else {
            logger.error('Some issues need manual changes.');
          }
          process.exit(1);
        } else {
          logger.newline();
          logger.success('All formatting checks passed!');
          process.exit(0);
        }
      }
    );
}
