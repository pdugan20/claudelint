/**
 * Validation Cache
 *
 * Caches validation results to speed up repeated validations.
 * Cache invalidation is based on:
 * - claudelint version (including build fingerprint)
 * - Validator name
 * - Configuration (rules, options)
 * - File and dependency fingerprints, including paths that did not exist
 */

import { createHash } from 'crypto';
import {
  existsSync,
  mkdirSync,
  readFileSync,
  writeFileSync,
  rmSync,
  unlinkSync,
  readdirSync,
  statSync,
  lstatSync,
  readlinkSync,
  realpathSync,
} from 'fs';
import { join, resolve as resolvePath } from 'path';
import type { ValidationResult } from '../validators/file-validator';
import { getConfigDirectory } from './config/overrides';
import { DiagnosticCollector } from './diagnostics';
import { isObject, isString } from './type-guards';

export interface CacheOptions {
  /** Enable caching (default: true) */
  enabled: boolean;
  /** Cache directory location */
  location: string;
  /** Hash file bytes or compare file metadata. Directories always use metadata. */
  strategy: 'content' | 'mtime';
  /**
   * Identifies the FILE SCOPE this run validated (--changed / --since), or undefined for a
   * full run.
   *
   * A scoped run validates a subset, so its result is not interchangeable with a full run's.
   * Without this in the cache key, `claudelint --since main` followed by `claudelint
   * check-all` returns the scoped run's cached "clean" verdict and misses real errors in
   * files the scoped run never looked at -- a silent false negative.
   */
  scope?: string;
}

interface CacheIndex {
  version: string;
  entries: Record<string, CacheEntry>;
}

interface CacheEntry {
  /** Hash of (version + validatorName + config) for lookup */
  hash: string;
  /** When this entry was created */
  timestamp: number;
  /** Filename of the cached result JSON */
  resultFile: string;
  /** Tie the result to this index entry even when two processes share the same key. */
  resultDigest: string;
  /** Fingerprints of the files actually validated. */
  fileFingerprints: Record<string, string>;
  /**
   * Paths rules depended on, such as files they checked exist, with their fingerprints or
   * ABSENT when they didn't exist at cache time (for invalidation)
   */
  dependencyFingerprints: Record<string, string>;
  /**
   * The files discovery found when the result was cached, sorted. A different list on the
   * next run, such as a newly added skill, means the result is stale.
   */
  discoveredFiles?: string[];
}

function isFingerprintMap(value: unknown): boolean {
  return isObject(value) && Object.values(value).every(isString);
}

function isCacheEntry(value: unknown): value is CacheEntry {
  return (
    isObject(value) &&
    isString(value.hash) &&
    /^[a-f0-9]{64}$/.test(value.hash) &&
    value.resultFile === value.hash + '.json' &&
    isString(value.resultDigest) &&
    typeof value.timestamp === 'number' &&
    isFingerprintMap(value.fileFingerprints) &&
    isFingerprintMap(value.dependencyFingerprints) &&
    (value.discoveredFiles === undefined ||
      (Array.isArray(value.discoveredFiles) && value.discoveredFiles.every(isString)))
  );
}

/** Options for a cache lookup or store */
export interface CacheFileOptions {
  /** The files the validator's discovery finds now (see FileValidator.discoverFiles) */
  discoveredFiles?: string[];
  snapshot?: CacheSnapshot;
}

/** A discovered file list in a stable form for comparison */
function normalizeFileList(files: string[]): string[] {
  return [...new Set(files.map((file) => resolvePath(file)))].sort();
}

/** Fingerprint of a dependency path that didn't exist when the result was cached */
const ABSENT = 'absent';

function digest(content: string | Buffer): string {
  return createHash('sha256').update(content).digest('hex');
}

/** An inaccessible or special file can't be compared safely. A missing input can. */
function fingerprint(file: string, strategy: CacheOptions['strategy']): string | undefined {
  let link = '';
  try {
    const entry = lstatSync(file, { bigint: true });
    if (entry.isSymbolicLink()) {
      // The chain itself affects the symlink and path rules, even for byte-identical targets.
      link = JSON.stringify([readlinkSync(file), String(entry.ino), String(entry.ctimeNs)]);
    }
    const stat = link ? statSync(file, { bigint: true }) : entry;
    if (!stat.isDirectory() && !stat.isFile()) return undefined;
    if (strategy === 'content' && stat.isFile()) {
      return JSON.stringify([
        link,
        realpathSync.native(file),
        String(stat.mode),
        digest(readFileSync(file)),
      ]);
    }
    return [link, stat.dev, stat.ino, stat.mode, stat.size, stat.mtimeNs, stat.ctimeNs].join(':');
  } catch (error) {
    const code = (error as NodeJS.ErrnoException).code;
    return code === 'ENOENT' || code === 'ENOTDIR' ? link + ABSENT : undefined;
  }
}

/** Record the first observation, before discovery or validation reads an input.
 * Recheck metadata after collecting the cache fingerprints to avoid storing
 * an old verdict under the new file's fingerprint.
 */
export class CacheSnapshot {
  private readonly initial = new Map<string, string | undefined>();

  observe = (file: string): void => {
    if (!this.initial.has(file)) this.initial.set(file, fingerprint(file, 'mtime'));
  };

  paths(): IterableIterator<string> {
    return this.initial.keys();
  }

  unchanged(required: string[] = []): boolean {
    // A dependency reported only after validation has no before value to compare.
    if (required.some((file) => !this.initial.has(file))) return false;
    return ![...this.initial.values()].includes(undefined) && this.changedPath() === undefined;
  }

  /** An unreadable input blocks caching, but must not start an endless watch loop. */
  changedPath(): string | undefined {
    for (const [file, before] of this.initial) {
      if (fingerprint(file, 'mtime') !== before) return file;
    }
    return undefined;
  }
}

export class ValidationCache {
  private options: CacheOptions;
  private index: CacheIndex;
  private indexPath: string;
  private filesDir: string;
  private version: string;

  constructor(
    options: Partial<CacheOptions> = {},
    private diagnostics?: DiagnosticCollector
  ) {
    this.options = {
      enabled: options.enabled ?? true,
      location: options.location || '.claudelint-cache',
      strategy: options.strategy || 'content',
      // Must be carried through: this constructor rebuilds `options` field by field, so a
      // field omitted here is silently dropped and getCacheKey() sees undefined.
      scope: options.scope,
    };

    this.indexPath = join(this.options.location, 'index.json');
    this.filesDir = join(this.options.location, 'files');
    this.version = this.getVersion();

    // Load or create index
    this.index = this.loadIndex();
  }

  /**
   * Get claudelint version from package.json, including build fingerprint
   * so that any rebuild invalidates the cache (e.g., rule changes, glob fixes).
   */
  private getVersion(): string {
    try {
      const pkgPath = join(__dirname, '../../package.json');
      const pkg = JSON.parse(readFileSync(pkgPath, 'utf-8')) as {
        version?: string;
      };
      const version = pkg.version || '0.0.0';

      // Use dist/index.js mtime as build fingerprint (more reliable than directory mtime)
      try {
        const entryPath = join(__dirname, '..', 'index.js');
        const entryStats = statSync(entryPath);
        return `${version}-${entryStats.mtime.getTime()}`;
      } catch {
        return version;
      }
    } catch {
      return '0.0.0';
    }
  }

  /**
   * Load cache index from disk
   */
  private loadIndex(): CacheIndex {
    if (!this.options.enabled) {
      return { version: this.version, entries: {} };
    }

    if (existsSync(this.indexPath)) {
      try {
        const raw: unknown = JSON.parse(readFileSync(this.indexPath, 'utf-8'));
        if (!isObject(raw) || !isString(raw.version) || !isObject(raw.entries)) {
          return { version: this.version, entries: {} };
        }
        // Drop individual incomplete entries without invalidating unrelated results.
        const entries: Record<string, CacheEntry> = {};
        for (const [name, entry] of Object.entries(raw.entries)) {
          if (isCacheEntry(entry)) entries[name] = entry;
        }
        const index = { version: raw.version, entries };
        // Invalidate if version changed
        if (index.version !== this.version) {
          this.cleanupStaleFiles(index);
          return { version: this.version, entries: {} };
        }
        return index;
      } catch {
        return { version: this.version, entries: {} };
      }
    }

    return { version: this.version, entries: {} };
  }

  /**
   * Save cache index to disk
   */
  private saveIndex(): void {
    if (!this.options.enabled) {
      return;
    }

    try {
      // Ensure cache directory exists
      if (!existsSync(this.options.location)) {
        mkdirSync(this.options.location, { recursive: true });
      }
      if (!existsSync(this.filesDir)) {
        mkdirSync(this.filesDir, { recursive: true });
      }

      writeFileSync(this.indexPath, JSON.stringify(this.index, null, 2), 'utf-8');
    } catch (error) {
      // Silently fail - caching is optional
      this.diagnostics?.warn(
        `Failed to save cache index: ${error instanceof Error ? error.message : String(error)}`,
        'CacheManager',
        'CACHE_SAVE_FAILED'
      );
    }
  }

  /** Relative overrides depend on the config directory, which isn't part of the JSON. */
  getCacheKey(validatorName: string, config?: unknown): string {
    const directory = config && typeof config === 'object' ? getConfigDirectory(config) : undefined;
    return digest(
      JSON.stringify([
        this.version,
        validatorName,
        config,
        directory,
        this.options.strategy,
        this.options.scope,
      ])
    );
  }

  private fingerprints(
    files: Iterable<string>,
    allowMissing: boolean
  ): Record<string, string> | undefined {
    const stored: Record<string, string> = {};
    for (const file of files) {
      const value = fingerprint(file, this.options.strategy);
      if (value === undefined || (!allowMissing && value === ABSENT)) return undefined;
      stored[file] = value;
    }
    return stored;
  }

  private unchanged(stored: Record<string, string>): boolean {
    return Object.entries(stored).every(
      ([file, previous]) => fingerprint(file, this.options.strategy) === previous
    );
  }

  /**
   * Get cached result for a validator
   *
   * Returns null (cache miss) if:
   * - Cache is disabled
   * - No entry exists for this validator + config combination
   * - Any validated file has been modified since caching
   * - Cache file is missing or corrupt
   */
  get(validatorName: string, config?: unknown, options?: CacheFileOptions): ValidationResult | null;
  /**
   * @deprecated Pass config as second argument. projectFiles parameter is ignored.
   */
  get(validatorName: string, projectFiles: string[], config?: unknown): ValidationResult | null;
  get(
    validatorName: string,
    configOrFiles?: unknown,
    maybeConfigOrOptions?: unknown
  ): ValidationResult | null {
    if (!this.options.enabled) {
      return null;
    }

    // Handle both old and new signatures
    const deprecated = Array.isArray(configOrFiles);
    const config = deprecated ? maybeConfigOrOptions : configOrFiles;
    const options = deprecated ? undefined : (maybeConfigOrOptions as CacheFileOptions | undefined);

    const cacheKey = this.getCacheKey(validatorName, config);
    const entry = this.index.entries[validatorName];

    if (!entry || entry.hash !== cacheKey) {
      return null;
    }

    // Verify file fingerprints — the core invalidation check
    if (!Object.keys(entry.fileFingerprints).length || !this.unchanged(entry.fileFingerprints)) {
      return null;
    }

    // A referenced file that was created, deleted or changed can change the result
    if (!this.unchanged(entry.dependencyFingerprints)) {
      return null;
    }

    // A file added to or removed from a discovered location changes what's checked
    if (options?.discoveredFiles) {
      if (!entry.discoveredFiles) return null;
      const current = normalizeFileList(options.discoveredFiles);
      if (
        current.length !== entry.discoveredFiles.length ||
        current.some((file, index) => file !== entry.discoveredFiles?.[index])
      ) {
        return null;
      }
    }

    // Load result from cache file
    const resultPath = join(this.filesDir, entry.resultFile);
    if (!existsSync(resultPath)) {
      return null;
    }

    try {
      const contents = readFileSync(resultPath, 'utf-8');
      if (
        digest(contents) !== entry.resultDigest ||
        (options?.snapshot && !options.snapshot.unchanged())
      )
        return null;
      return JSON.parse(contents) as ValidationResult;
    } catch {
      return null;
    }
  }

  /**
   * Store validation result in cache
   *
   * File fingerprints are extracted from result.validatedFiles.
   * If no validatedFiles are present, files referenced in errors/warnings are used.
   */
  set(
    validatorName: string,
    result: ValidationResult,
    config?: unknown,
    options?: CacheFileOptions
  ): void;
  /**
   * @deprecated Pass config as third argument. projectFiles parameter is ignored.
   */
  set(
    validatorName: string,
    result: ValidationResult,
    projectFiles: string[],
    config?: unknown
  ): void;
  set(
    validatorName: string,
    result: ValidationResult,
    configOrFiles?: unknown,
    maybeConfigOrOptions?: unknown
  ): void {
    if (!this.options.enabled) {
      return;
    }

    // Handle both old and new signatures
    const deprecated = Array.isArray(configOrFiles);
    const config = deprecated ? maybeConfigOrOptions : configOrFiles;
    const options = deprecated ? undefined : (maybeConfigOrOptions as CacheFileOptions | undefined);

    try {
      const cacheKey = this.getCacheKey(validatorName, config);
      const resultFileName = `${cacheKey}.json`;
      const resultPath = join(this.filesDir, resultFileName);
      const files = normalizeFileList(this.extractFilesFromResult(result));
      const inputs = new Set([
        ...(options?.snapshot?.paths() ?? []),
        ...normalizeFileList(result.dependencies ?? []),
      ]);
      for (const file of files) inputs.delete(file);
      const fileFingerprints = this.fingerprints(files, false);
      const dependencyFingerprints = this.fingerprints(inputs, true);
      if (
        !fileFingerprints ||
        !dependencyFingerprints ||
        (options?.snapshot && !options.snapshot.unchanged([...files, ...inputs]))
      )
        return;

      this.cleanupEntryFile(validatorName);
      mkdirSync(this.filesDir, { recursive: true });
      const storedResult = { ...result };
      delete storedResult.validatedFiles;
      delete storedResult.dependencies;
      const contents = JSON.stringify(storedResult, null, 2);
      writeFileSync(resultPath, contents, 'utf-8');

      // Update index
      this.index.entries[validatorName] = {
        hash: cacheKey,
        timestamp: Date.now(),
        resultFile: resultFileName,
        resultDigest: digest(contents),
        fileFingerprints,
        dependencyFingerprints,
        discoveredFiles: options?.discoveredFiles
          ? normalizeFileList(options.discoveredFiles)
          : undefined,
      };

      this.saveIndex();
    } catch (error) {
      // Silently fail - caching is optional
      this.diagnostics?.warn(
        `Failed to cache result: ${error instanceof Error ? error.message : String(error)}`,
        'CacheManager',
        'CACHE_WRITE_FAILED'
      );
    }
  }

  /**
   * Extract file paths from a validation result for fingerprinting
   *
   * Prefers result.validatedFiles (set by validators during file discovery).
   * Falls back to files referenced in errors and warnings.
   */
  private extractFilesFromResult(result: ValidationResult): string[] {
    // Prefer explicit validatedFiles from the validator
    if (result.validatedFiles && result.validatedFiles.length > 0) {
      return result.validatedFiles;
    }

    // Fallback: extract unique file paths from errors and warnings
    const files = new Set<string>();
    for (const error of result.errors) {
      if (error.file) {
        files.add(error.file);
      }
    }
    for (const warning of result.warnings) {
      if (warning.file) {
        files.add(warning.file);
      }
    }
    return [...files];
  }

  /**
   * Delete the cached result file for a validator entry (if it exists)
   */
  private cleanupEntryFile(validatorName: string): void {
    const entry = this.index.entries[validatorName];
    if (entry) {
      const oldPath = join(this.filesDir, entry.resultFile);
      try {
        if (existsSync(oldPath)) {
          unlinkSync(oldPath);
        }
      } catch {
        // Best-effort cleanup
      }
    }
  }

  /**
   * Clean up all result files from a stale index (e.g., after version change)
   */
  private cleanupStaleFiles(staleIndex: CacheIndex): void {
    for (const entry of Object.values(staleIndex.entries)) {
      const filePath = join(this.filesDir, entry.resultFile);
      try {
        if (existsSync(filePath)) {
          unlinkSync(filePath);
        }
      } catch {
        // Best-effort cleanup
      }
    }
  }

  /**
   * Clear entire cache
   */
  clear(): void {
    if (existsSync(this.options.location)) {
      try {
        rmSync(this.options.location, { recursive: true, force: true });
        this.index = { version: this.version, entries: {} };
      } catch (error) {
        this.diagnostics?.error(
          `Failed to clear cache: ${error instanceof Error ? error.message : String(error)}`,
          'CacheManager',
          'CACHE_CLEAR_FAILED'
        );
        throw error;
      }
    }
  }

  /**
   * Get cache statistics
   */
  getStats(): { totalEntries: number; cacheSize: number } {
    let totalEntries = 0;
    let cacheSize = 0;

    if (existsSync(this.filesDir)) {
      const files = readdirSync(this.filesDir);
      totalEntries = files.length;

      for (const file of files) {
        try {
          const stats = statSync(join(this.filesDir, file));
          cacheSize += stats.size;
        } catch {
          // Ignore errors
        }
      }
    }

    return { totalEntries, cacheSize };
  }
}
