import { Command } from 'commander';
import { watch, watchFile, unwatchFile, statSync, type Stats } from 'fs';
import { resolve, relative, extname, dirname, isAbsolute, sep } from 'path';
import { CustomRuleLoader } from '../../utils/rules/loader';
import { RuleRegistry } from '../../utils/rules/registry';
import { Reporter } from '../../utils/reporting/reporting';
import { loadConfig, validateLoadedConfig } from '../utils/config-loader';
import { loadProjectRules, validateProject } from '../utils/check-project';
import { logger } from '../utils/logger';
import { resolveExitCode } from '../utils/exit-code';
import { WatchOptions } from '../types';
import { WATCH_TRIGGERS } from '../../utils/filesystem/patterns';
import { withInputTracking, trackInput } from '../../utils/filesystem/inputs';
import { CacheSnapshot } from '../../utils/cache';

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

function outside(root: string, file: string): boolean {
  const path = relative(root, file);
  return isAbsolute(path) || path === '..' || path.startsWith('..' + sep);
}

/** A native CommonJS helper can stay in Node's cache even when jiti reloads
 * the entry file. Only refresh local modules first loaded by this check. */
async function freshProjectRules<T>(
  root: string,
  run: (observeModules: () => void) => Promise<T>
): Promise<T> {
  const loaded = new Set(Object.keys(require.cache));
  function localModules() {
    return Object.keys(require.cache).filter(
      (file) =>
        !loaded.has(file) &&
        !outside(root, file) &&
        !excluded.test(file) &&
        outside(resolve(__dirname, '../..'), file)
    );
  }
  try {
    return await run(() => localModules().forEach(trackInput));
  } finally {
    for (const file of localModules()) {
      trackInput(file);
      delete require.cache[file];
    }
  }
}

async function check(options: WatchOptions, projectRoot: string) {
  return freshProjectRules(projectRoot, (observeModules) =>
    RuleRegistry.withLocalRules(async () => {
      const config = loadConfig(options);
      const loader = new CustomRuleLoader({ moduleCache: true });
      const hasCustomRules = await loadProjectRules(projectRoot, options, loader);
      observeModules();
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
    })
  );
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
      const external = new Map<string, () => void>();

      function queue(file: string): void {
        pending.add(relative(cwd, file) || '.');
        clearTimeout(timer);
        timer = setTimeout(() => {
          timer = undefined;
          void run();
        }, interval);
      }

      // The recursive watcher only covers cwd. Follow the selected config,
      // its extends chain and referenced files outside the tree, even if
      // they are removed and later recreated by an editor.
      function observe(file: string): void {
        if (current.has(file)) return;
        if (outside(cwd, file)) {
          current.add(file);
          if (!external.has(file) && !excluded.test(file)) {
            const changed = (now: Stats, before: Stats) => {
              // watchFile immediately signals missing paths on subscription.
              if (now.nlink || before.nlink) queue(file);
            };
            watchFile(file, { interval: 250, persistent: false }, changed);
            external.set(file, () => unwatchFile(file, changed));
          }
          return;
        }
        // A rename can notify us about a containing directory instead of the file.
        for (let path = file; path !== cwd && !current.has(path); path = dirname(path))
          current.add(path);
      }

      function updateSubscriptions(): void {
        dependencies = current;
        for (const [file, close] of external) {
          if (!current.has(file)) {
            close();
            external.delete(file);
          }
        }
      }

      async function run(): Promise<void> {
        if (running) return;
        running = true;
        current = new Set();
        if (pending.size) {
          logger.newline();
          logger.info('Change detected: ' + [...pending].join(', '));
          pending.clear();
        }
        const snapshot = new CacheSnapshot();
        try {
          const report = await withInputTracking(
            (file) => {
              snapshot.observe(file);
              observe(file);
            },
            () => check(options, cwd)
          ).catch(
            (error: unknown) => () =>
              logger.error(error instanceof Error ? error.message : String(error))
          );
          // Synchronous validation can finish before a queued OS notification arrives.
          const changed = snapshot.changedPath();
          if (changed) queue(changed);
          if (!pending.size) {
            updateSubscriptions();
            report();
          }
        } finally {
          running = false;
          // Drain edits whose debounce expired during this run.
          if (pending.size && !timer) void run();
        }
      }

      const watcher = watch(cwd, { recursive: true }, (event, filename) => {
        // A missing filename is valid on some platforms.
        if (!filename) return queue(cwd);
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
        queue(file);
      });

      watcher.on('error', (error) => {
        logger.error('Watcher failed: ' + error.message);
        watcher.close();
        process.exit(2);
      });
      const stop = () => {
        clearTimeout(timer);
        watcher.close();
        for (const close of external.values()) close();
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
