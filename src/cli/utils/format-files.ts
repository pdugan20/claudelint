import { withIgnoreOptions } from '../../utils/config/ignore';
import type { ClaudeLintConfig } from '../../utils/config/types';
import { findFiles, realpathOrSelf } from '../../utils/filesystem/files';
import { isWithin } from '../../utils/filesystem/paths';
import {
  FORMATTABLE_MARKDOWN,
  FORMATTABLE_JSON,
  FORMATTABLE_YAML,
  FORMATTABLE_SHELL,
} from '../../utils/filesystem/patterns';
import { ClaudeMdValidator } from '../../validators/claude-md';

/** Use the validator's reader and import discovery without executing any rules. */
export async function findAllFormattableFiles(projectRoot: string, config: ClaudeLintConfig = {}) {
  const discover = async (patterns: readonly string[]) => {
    const files = new Set<string>();
    for (const pattern of patterns) {
      for (const file of await findFiles(pattern, projectRoot)) files.add(file);
    }
    return [...files];
  };

  const [instructions, markdown, json, yaml, shell] = await withIgnoreOptions({ config }, () =>
    Promise.all([
      new ClaudeMdValidator({ projectRoot, config }).discoverFiles(),
      discover(FORMATTABLE_MARKDOWN),
      discover(FORMATTABLE_JSON),
      discover(FORMATTABLE_YAML),
      discover(FORMATTABLE_SHELL),
    ])
  );
  // A local import can point through a symlink to an external document or to
  // another selected path. Format only project files, once per physical file.
  const root = await realpathOrSelf(projectRoot);
  const selected = new Map<string, string>();
  for (const file of [...markdown, ...instructions]) {
    const real = await realpathOrSelf(file);
    if (isWithin(root, real) && !selected.has(real)) selected.set(real, file);
  }
  return { markdown: [...selected.values()], json, yaml, shell };
}
