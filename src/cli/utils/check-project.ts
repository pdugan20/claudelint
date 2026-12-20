import { resolve } from 'path';
import { minimatch } from 'minimatch';
import { ValidatorRegistry } from '../../utils/validators/factory';
import { Reporter } from '../../utils/reporting/reporting';
import { WorkspaceIgnore } from '../../utils/config/ignore';
import { ClaudeLintConfig } from '../../utils/config/types';
import { ConfigError } from '../../utils/config/resolver';
import { ValidationCache } from '../../utils/cache';
import { CustomRuleLoader } from '../../utils/rules/loader';
import { CheckAllOptions } from '../types';
import { logger } from './logger';

export async function loadProjectRules(
  projectRoot: string,
  options: CheckAllOptions
): Promise<void> {
  if (options.customRules === false) return;
  const loaded = await new CustomRuleLoader().loadCustomRules(projectRoot);
  if (!options.verbose || !loaded.length) return;
  const failed = loaded.filter((rule) => !rule.success);
  logger.success(`Loaded ${loaded.length - failed.length} custom rule(s)`);
  if (failed.length) {
    logger.warn(`Failed to load ${failed.length} custom rule(s):`);
    for (const failure of failed) logger.detail(`- ${failure.filePath}: ${failure.error}`);
  }
}

interface ProjectCheck {
  options: CheckAllOptions;
  projectRoot: string;
  workspaceIgnore?: WorkspaceIgnore;
  config: ClaudeLintConfig;
  reporter: Reporter;
  changedFiles?: string[];
  stdin?: { stdinFilename: string; stdinContent: string };
}

function projectCache({
  options,
  projectRoot,
  changedFiles,
  stdin,
  workspaceIgnore,
}: ProjectCheck) {
  // Scope cache entries to a project even when several packages share an absolute cache directory.
  if (
    stdin ||
    options.cache === false ||
    options.ignore === false ||
    options.ignorePattern?.length ||
    options.customRules === false ||
    options.fix ||
    options.fixDryRun
  )
    return null;
  return new ValidationCache({
    enabled: true,
    location: resolve(projectRoot, options.cacheLocation || '.claudelint-cache'),
    strategy: options.cacheStrategy === 'content' ? 'content' : 'mtime',
    scope: JSON.stringify([
      projectRoot,
      workspaceIgnore,
      changedFiles ? [...changedFiles].sort() : null,
    ]),
  });
}

/** The same validator selection and cache policy apply to a single run and each package. */
export async function validateProject(check: ProjectCheck) {
  const { options, projectRoot, config, reporter, changedFiles, stdin } = check;
  if (!stdin && changedFiles?.length === 0) return [];
  const validators = ValidatorRegistry.getAllMetadata().filter(
    (meta) =>
      meta.enabled &&
      (!stdin ||
        meta.filePatterns.some((pattern) => minimatch(stdin.stdinFilename, pattern, { dot: true })))
  );
  if (stdin && !validators.length) {
    throw new ConfigError(
      `No validator matches filename "${stdin.stdinFilename}". Use --stdin-filename to specify the file type (e.g., CLAUDE.md, .claude/settings.json).`
    );
  }
  const cache = projectCache(check);
  const validatorOptions = {
    ...options,
    ...stdin,
    workspaceIgnore: check.workspaceIgnore,
    projectRoot,
    config,
    changedFiles,
    mcpChecksToml: validators.some((meta) => meta.id === 'mcp'),
  };
  return Promise.all(
    validators.map(async ({ id, name }) => {
      const validator = ValidatorRegistry.create(id, validatorOptions);
      const result = await reporter.runValidator(
        name,
        () => validator.validate(),
        cache,
        config,
        () => validator.discoverFiles()
      );
      return { ...result, id };
    })
  );
}
