import { resolve } from 'path';
import { ValidatorRegistry } from '../../utils/validators/factory';
import { Reporter } from '../../utils/reporting/reporting';
import { filterIgnored, WorkspaceIgnore } from '../../utils/config/ignore';
import { ClaudeLintConfig } from '../../utils/config/types';
import { ConfigError } from '../../utils/config/resolver';
import { ValidationCache } from '../../utils/cache';
import { CustomRuleLoader } from '../../utils/rules/loader';
import { CheckAllOptions } from '../types';
import { assertCustomRulesLoaded } from './config-loader';
import { logger } from './logger';

export async function loadProjectRules(
  projectRoot: string,
  options: CheckAllOptions,
  loader = new CustomRuleLoader()
): Promise<boolean> {
  if (options.customRules === false) return false;
  const loaded = await loader.loadCustomRules(projectRoot);
  assertCustomRulesLoaded(loaded);
  if (options.verbose && loaded.length) logger.success(`Loaded ${loaded.length} custom rule(s)`);
  return loaded.length > 0;
}

interface ProjectCheck {
  options: CheckAllOptions;
  projectRoot: string;
  workspaceIgnore?: WorkspaceIgnore;
  hasCustomRules: boolean;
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
  hasCustomRules,
}: ProjectCheck) {
  // Scope cache entries to a project even when several packages share an absolute cache directory.
  if (
    stdin ||
    options.cache === false ||
    options.ignore === false ||
    options.ignorePattern?.length ||
    // A project rule can import arbitrary local helpers that aren't in the file list.
    hasCustomRules ||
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
  const validators = stdin
    ? ValidatorRegistry.forFile(stdin.stdinFilename, projectRoot)
    : ValidatorRegistry.getAllMetadata().filter((meta) => meta.enabled);
  if (stdin && !validators.length) {
    throw new ConfigError(
      `No validator matches filename "${stdin.stdinFilename}". Use --stdin-filename to specify the file type (e.g., CLAUDE.md, .claude/settings.json).`
    );
  }
  const cache = projectCache(check);
  const validatorOptions = {
    ...options,
    ...stdin,
    stdinFilename: stdin && resolve(projectRoot, stdin.stdinFilename),
    workspaceIgnore: check.workspaceIgnore,
    projectRoot,
    config,
    changedFiles,
    mcpChecksToml: validators.some((meta) => meta.id === 'mcp'),
  };
  if (
    validatorOptions.stdinFilename &&
    !filterIgnored([validatorOptions.stdinFilename], projectRoot, validatorOptions).length
  )
    return [];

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
