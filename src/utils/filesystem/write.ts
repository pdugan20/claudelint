import {
  accessSync,
  chmodSync,
  constants,
  closeSync,
  openSync,
  linkSync,
  lstatSync,
  mkdirSync,
  rmdirSync,
  readFileSync,
  realpathSync,
  renameSync,
  rmSync,
  statSync,
  writeFileSync,
} from 'fs';
import { randomUUID } from 'crypto';
import { dirname, join } from 'path';

export interface FileChange {
  path: string;
  /** null means this file must be new. */
  source: string | null;
  output: string;
  mode?: number;
  createParent?: boolean;
}

function checkSource(change: FileChange, target: string): void {
  if (change.source === null) {
    if (!lstatSync(change.path, { throwIfNoEntry: false })) return;
  } else if (
    realpathSync(change.path) === target &&
    readFileSync(target).equals(Buffer.from(change.source))
  ) {
    return;
  }
  throw new Error(`${change.path} changed since it was read. Run claudelint again.`);
}

/**
 * Stage the entire batch before publishing any changes. Recheck each snapshot just
 * before replacement. Link new files exclusively to avoid clobbering a concurrent create.
 */
export function writeChanges(changes: FileChange[]): void {
  const staged: { change: FileChange; target: string; temporary: string }[] = [];
  const saved: string[] = [];
  const targets = new Map<string, FileChange>();
  const createdDirs: string[] = [];
  try {
    for (const change of changes) {
      const target = change.source === null ? change.path : realpathSync(change.path);
      const previous = targets.get(target);
      if (previous) {
        if (previous.source !== change.source || previous.output !== change.output) {
          throw new Error(`Conflicting edits for ${change.path} and ${previous.path}`);
        }
        continue;
      }
      targets.set(target, change);
      if (change.createParent && !lstatSync(dirname(target), { throwIfNoEntry: false })) {
        mkdirSync(dirname(target));
        createdDirs.push(dirname(target));
      }
      let mode = change.mode;
      if (change.source !== null) {
        const stat = statSync(target);
        if (!stat.isFile() || !(stat.mode & 0o222)) {
          throw new Error(`Cannot write to ${change.path}`);
        }
        accessSync(target, constants.W_OK);
        mode = stat.mode & 0o777;
      }
      const temporary = join(dirname(target), `.claudelint-${randomUUID()}.tmp`);
      const fd = openSync(temporary, 'wx', mode ?? 0o666);
      staged.push({ change, target, temporary });
      try {
        writeFileSync(fd, change.output);
        if (mode !== undefined) chmodSync(temporary, mode);
      } finally {
        closeSync(fd);
      }
    }

    if (staged.length > 1) {
      for (const { change, target } of staged) checkSource(change, target);
    }
    for (const { change, target, temporary } of staged) {
      checkSource(change, target);
      if (change.source === null) linkSync(temporary, target);
      else renameSync(temporary, target);
      saved.push(change.path);
    }
  } catch (error) {
    if (!saved.length) throw error;
    throw new Error(`Saved ${saved.join(', ')} before a later write failed: ${String(error)}`, {
      cause: error,
    });
  } finally {
    for (const { temporary } of staged) rmSync(temporary, { force: true });
    for (const dir of createdDirs) {
      // Remove only a directory we created that is still empty after a failure.
      if (saved.some((file) => dirname(file) === dir)) continue;
      try {
        rmdirSync(dir);
      } catch {
        // Another process may have populated or removed it. Preserve the original write error.
      }
    }
  }
}
