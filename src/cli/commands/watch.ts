import { Command } from 'commander';
import { watch, statSync } from 'fs';
import { resolve, relative, extname, dirname } from 'path';
import { RuleRegistry } from '../../utils/rules/registry';
import { Reporter } from '../../utils/reporting/reporting';
import { loadConfig, validateLoadedConfig } from '../utils/config-loader';
import { loadProjectRules, validateProject } from '../utils/check-project';
import { logger } from '../utils/logger';
import { resolveExitCode } from '../utils/exit-code';
import { WatchOptions } from '../types';
import { WATCH_TRIGGERS } from '../../utils/filesystem/patterns';
import { withInputTracking } from '../../utils/filesystem/inputs';

/** Built-in triggers cover newly created inputs that no previous check could observe. */
export function getTriggeredValidators(filePath: string): string[] {
  const path = filePath.replace(/\\/g, '/');
  return Object.keys(WATCH_TRIGGERS).filter((id) =>
    WATCH_TRIGGERS[id].some((suffix) => path.endsWith(suffix))
  );
}

const excluded = /(^|[\\/])(?:node_modules|\.git|\.claudelint-cache)(?:[\\/]|$)/;

export function isWatchedFile(filename: string): boolean {
  if (excluded.test(filename)) return false;
  const path = filename.replace(/\\/g, '/');
  if (/(^|\/)(?:\.claudelintignore|\.gitignore)$/.test(path)) return true;
  if (/(^|\/)\.claudelint\/rules(?:\/|$)/.test(path)) return true;
  if (/(^|\/)skills\/[^/]+\/(?:scripts\/.+|[^/]+)\.(?:bash|js|py)$/.test(path)) return true;
  const extension = extname(path);
  if (extension === '.toml') return /(^|\/)\.codex\/config\.toml$/.test(path);
  return extension === '.json' || getTriggeredValidators(path).length > 0;
}

async function check(options: WatchOptions, projectRoot: string) {
  return RuleRegistry.withLocalRules(async () => {
    const config = loadConfig(options);
    const hasCustomRules = await loadProjectRules(projectRoot, options);
    validateLoadedConfig(config, options);
    const reporter = new Reporter({
      verbose: options.verbose,
      warningsAsErrors: options.warningsAsErrors,
      color: true,
    });
    // A changed input can also select a different reader, rule set or dependency graph.
    // Only a complete pass can report that the whole project is clean.
    const results = await validateProject({
      reporter,
      options: { ...options, cache: false },
      projectRoot,
      config,
      hasCustomRules,
    });
    return () => {
      reporter.reportParallelResults(results);
      const errors = results.reduce((sum, r) => sum + r.result.errors.length, 0);
      const warnings = results.reduce((sum, r) => sum + r.result.warnings.length, 0);
      if (!errors && !warnings) return logger.success('All checks passed');
      const summary = `${errors} error${errors === 1 ? '' : 's'}, ${warnings} warning${warnings === 1 ? '' : 's'}`;
      if (
        resolveExitCode({
          totalErrors: errors,
          totalWarnings: warnings,
          maxWarnings: config.maxWarnings,
          warningsAsErrors: options.warningsAsErrors,
        })
      ) {
        logger.error('Check failed. ' + summary);
      } else {
        logger.info(summary);
      }
    };
  });
}

export function registerWatchCommand(program: Command): void {
  program
    .command('watch')
    .description('Watch for file changes and re-validate automatically')
    .option('-v, --verbose', 'Verbose output')
    .option('--warnings-as-errors', 'Treat warnings as errors')
    .option('-c, --config <path>', 'Path to configuration file')
    .option('--no-config', 'Disable configuration file loading')
    .option('--debounce <ms>', 'Debounce interval in milliseconds', '300')
    .action(async (options: WatchOptions) => {
      const interval = Number(options.debounce);
      if (!Number.isInteger(interval) || interval < 0 || interval > 2_147_483_647)
        throw new Error('--debounce must be a nonnegative integer up to 2147483647.');
      const cwd = process.cwd();
      const pending = new Set<string>();
      let timer: ReturnType<typeof setTimeout> | undefined;
      let running = false;
      let dependencies = new Set<string>();
      let current = new Set<string>();

      // Register before the first read, including missing inputs. A rename can
      // notify us about the containing directory instead of the individual file.
      const observe = (file: string) => {
        for (let path = file; path !== cwd && !current.has(path); path = dirname(path)) {
          current.add(path);
          if (dirname(path) === path) break;
        }
      };

      async function run(): Promise<void> {
        if (running) return;
        running = true;
        current = new Set();
        if (pending.size) {
          logger.newline();
          logger.info('Change detected: ' + [...pending].join(', '));
          pending.clear();
        }
        try {
          const report = await withInputTracking(observe, () => check(options, cwd));
          if (!pending.size) {
            dependencies = current;
            report();
          }
        } catch (error) {
          if (!pending.size) logger.error(error instanceof Error ? error.message : String(error));
        } finally {
          running = false;
          // If the debounce expired during the check, drain the queue now.
          if (pending.size && !timer) void run();
        }
      }

      const watcher = watch(cwd, { recursive: true }, (event, filename) => {
        if (filename) {
          if (excluded.test(filename)) return;
          const file = resolve(cwd, filename);
          if (!isWatchedFile(filename) && !dependencies.has(file) && !current.has(file)) {
            if (event !== 'rename') return;
            try {
              if (!statSync(file).isDirectory()) return;
            } catch {
              return;
            }
          }
        }
        // Missing filenames are valid on some platforms. Recheck the whole project.
        pending.add(filename ? relative(cwd, resolve(cwd, filename)) : '.');
        clearTimeout(timer);
        timer = setTimeout(() => {
          timer = undefined;
          void run();
        }, interval);
      });

      watcher.on('error', (error) => {
        logger.error('Watcher failed: ' + error.message);
        watcher.close();
        process.exit(2);
      });
      const stop = () => {
        clearTimeout(timer);
        watcher.close();
        logger.info('Stopping watcher...');
        process.exit(0);
      };
      process.once('SIGINT', stop);
      process.once('SIGTERM', stop);
      logger.info('Watching for changes...');
      logger.info('Directory: ' + cwd);
      logger.info('Press Ctrl+C to stop');
      logger.newline();
      await run();
    });
}
