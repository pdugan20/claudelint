// Base validator class that all validators extend

import * as path from 'path';
import { statSync } from 'fs';
import { isWithin } from '../utils/filesystem/paths';
import { trackInput } from '../utils/filesystem/inputs';
import type { z } from 'zod';
import { validateFrontmatterWithSchema } from '../utils/formats/schema';
import { filterIgnored, withIgnoreOptions, WorkspaceIgnore } from '../utils/config/ignore';
import { bindFix } from '../utils/rules/edits';
import { ClaudeLintConfig, TargetAgent, resolveTargets } from '../utils/config/types';
import { formatError } from '../utils/validators/helpers';
import { RuleId } from '../rules/rule-ids';
import { RuleCategory, Rule, isRuleDeprecated, getDeprecationInfo } from '../types/rule';
import {
  extractFrontmatter,
  extractBodyContent,
  maskCodeBlocks,
  stripCodeBlocks,
} from '../utils/formats/markdown';
import { ConfigResolver } from '../utils/config/resolver';
import { RuleRegistry } from '../utils/rules/registry';
import { DiagnosticCollector } from '../utils/diagnostics';

// Discovery globs are project-relative. When --path names a component folder
// or a subdirectory in it, start at its owner and keep only files under --path.
const componentDirs = new Set(['.claude', '.agents', '.codex', '.claude-plugin', '.codex-plugin']);

function discoveryRoot(directory: string, root: string): string {
  for (let current = directory; current !== root; current = path.dirname(current)) {
    const parent = path.dirname(current);
    if (parent === current) break;
    if (componentDirs.has(path.basename(current))) return parent;
  }
  if (
    directory !== root &&
    ['agents', 'hooks', 'output-styles'].includes(path.basename(directory))
  ) {
    return path.dirname(directory);
  }
  return directory;
}

/**
 * Automatic fix that can be applied to resolve a validation issue.
 *
 * Uses ESLint-style character-range edits: `range` specifies the start
 * (inclusive) and end (exclusive) character offsets in the source, and
 * `text` is the replacement string. The fix is applied as:
 * `source.slice(0, range[0]) + text + source.slice(range[1])`
 *
 * - Insertion: `range: [n, n]` (zero-length range) + `text: "inserted"`
 * - Deletion: `range: [start, end]` + `text: ""`
 * - Replacement: `range: [start, end]` + `text: "replacement"`
 */
export interface AutoFix<Id extends string = RuleId> {
  /** Unique identifier for the rule that provides this fix */
  ruleId: Id;
  /** Human-readable description of what the fix does */
  description: string;
  /** The file path to fix */
  filePath: string;
  /** Start and end character offsets in the source (0-based, start inclusive, end exclusive) */
  range: [number, number];
  /** Replacement text (empty string for deletion) */
  text: string;
}

/**
 * Represents a validation issue before severity is applied
 */
export interface ValidationIssue {
  /** Issue message describing the problem */
  message: string;
  /** File path where the issue occurred */
  file?: string;
  /** Line number where the issue occurred */
  line?: number;
  /** Actual source of a nested import. The main line identifies the import in the linted file. */
  importLocation?: { file: string; line: number };
  /** Unique identifier for the rule that triggered this issue (required for config support) */
  ruleId?: RuleId;
  /** Default severity (only used when ruleId is undefined, for backward compatibility) */
  defaultSeverity?: 'error' | 'warning';
  /** Quick fix suggestion text */
  fix?: string;
  /** Detailed explanation of why this issue matters */
  explanation?: string;
  /** Step-by-step instructions on how to fix the issue */
  howToFix?: string;
  /** Automatic fix that can be applied */
  autoFix?: AutoFix;
}

/**
 * Represents a validation error with location and fix information
 */
export interface ValidationError {
  /** Error message describing the issue */
  message: string;
  /** File path where the error occurred */
  file?: string;
  /** Line number where the error occurred */
  line?: number;
  /** Actual source of a nested import. The main line identifies the import in the linted file. */
  importLocation?: { file: string; line: number };
  /** Severity level (always 'error' for this interface) */
  severity: 'error';
  /** Unique identifier for the rule that triggered this error */
  ruleId?: RuleId;
  /** Quick fix suggestion text */
  fix?: string;
  /** Detailed explanation of why this issue matters */
  explanation?: string;
  /** Step-by-step instructions on how to fix the issue */
  howToFix?: string;
  /** Automatic fix that can be applied */
  autoFix?: AutoFix;
}

/**
 * Represents a validation warning with location and fix information
 */
export interface ValidationWarning {
  /** Warning message describing the issue */
  message: string;
  /** File path where the warning occurred */
  file?: string;
  /** Line number where the warning occurred */
  line?: number;
  /** Actual source of a nested import. The main line identifies the import in the linted file. */
  importLocation?: { file: string; line: number };
  /** Severity level (always 'warning' for this interface) */
  severity: 'warning';
  /** Unique identifier for the rule that triggered this warning */
  ruleId?: RuleId;
  /** Quick fix suggestion text */
  fix?: string;
  /** Detailed explanation of why this issue matters */
  explanation?: string;
  /** Step-by-step instructions on how to fix the issue */
  howToFix?: string;
  /** Automatic fix that can be applied */
  autoFix?: AutoFix;
}

/**
 * Information about a deprecated rule that was used during validation
 */
export interface DeprecatedRuleUsage {
  /** Rule ID of the deprecated rule */
  ruleId: RuleId;
  /** Reason for deprecation */
  reason: string;
  /** Replacement rule IDs (if any) */
  replacedBy?: RuleId[];
  /** Version when deprecated */
  deprecatedSince?: string;
  /** Version when it will be removed */
  removeInVersion?: string | null;
  /** URL to migration guide */
  url?: string;
}

/**
 * Metadata about what a validator scanned during validation.
 * Used to distinguish "clean" (files checked, no issues) from
 * "not applicable" (no files to check).
 */
export interface ScanMetadata {
  /** Number of files scanned */
  filesScanned: number;
  /** Actual file paths that were scanned */
  filesFound: string[];
  /** Whether the validator was skipped (no applicable files found) */
  skipped: boolean;
  /** Reason for skipping (when skipped is true) */
  skipReason?: string;
}

/**
 * Result of a validation operation containing errors and warnings
 */
export interface ValidationResult {
  /** Whether validation passed (no errors or warnings) */
  valid: boolean;
  /** List of validation errors found */
  errors: ValidationError[];
  /** List of validation warnings found */
  warnings: ValidationWarning[];
  /** List of deprecated rules that were used during validation */
  deprecatedRulesUsed?: DeprecatedRuleUsage[];
  /** Files that were validated (used for cache invalidation) */
  validatedFiles?: string[];
  /**
   * Other paths the result depends on, such as files rules checked exist (used for cache
   * invalidation). Each may be a file or folder, and may not exist.
   */
  dependencies?: string[];
  /** Metadata about what was scanned by this validator */
  scanMetadata?: ScanMetadata;
}

/** Disk readers by project root and physical instruction path, scoped to one lintFiles call. */
export type InstructionReaderIndex = Map<string, ReadonlyMap<string, ReadonlySet<TargetAgent>>>;

/**
 * Base configuration options shared by all validators
 */
export interface BaseValidatorOptions {
  /** Discovery root for this invocation, independent of an explicit --path. */
  projectRoot?: string;
  /** Exclusions relative to the workspace enclosing this package. */
  workspaceIgnore?: WorkspaceIgnore;
  /** Only disk batches can share selection. Virtual overlays need their own discovery. */
  diskReaders?: InstructionReaderIndex;
  /** Custom path to validate (overrides default discovery) */
  path?: string;
  /** Enable verbose output with additional details */
  verbose?: boolean;
  /** Treat warnings as errors (fail build on warnings) */
  warningsAsErrors?: boolean;
  /** Configuration object */
  config?: ClaudeLintConfig;
  /** Set to false to skip project ignore files and configured patterns. */
  ignore?: boolean;
  /** Additional CLI ignore patterns. */
  ignorePattern?: string[];
  /** The same run already includes the MCP validator for shared Codex TOML. */
  mcpChecksToml?: boolean;
  /** Content provided via stdin (bypasses file reading) */
  stdinContent?: string;
  /** Filename for stdin content (used for validator matching and reporting) */
  stdinFilename?: string;
  /**
   * ABSOLUTE paths of the files that changed, from --changed / --since.
   *
   * When set, a validator scans only the intersection of what it discovers and this list.
   * Undefined means "no VCS filter" -- scan everything, which is the default.
   *
   * An EMPTY array is meaningful and must not be confused with undefined: it means the VCS
   * reported no changed files, so a validator should scan nothing.
   */
  changedFiles?: string[];
}

/**
 * Virtual file representing stdin content with a filename
 */
export interface VirtualFile {
  /** File path (for reporting and validator matching) */
  path: string;
  /** File content (pre-read from stdin) */
  content: string;
}

/**
 * Legacy alias for backwards compatibility
 * @deprecated Use BaseValidatorOptions or specific validator options instead
 */
export type ValidatorOptions = BaseValidatorOptions;

interface DisabledRule {
  ruleId: string; // Can be RuleId, 'all', or invalid rule IDs from comments
  startLine?: number;
  endLine?: number;
  used?: boolean;
  commentLine?: number; // Line where the disable comment appears
}

/**
 * Base validator class for text-based and markdown file validation
 *
 * FileValidator provides the foundation for validating text/markdown files like
 * CLAUDE.md, SKILL.md, AGENT.md, and output style .md files. It handles:
 * - Issue collection and aggregation
 * - Rule execution via category-based auto-discovery
 * - Inline disable comment parsing (claudelint-disable, etc.)
 * - Config-based rule enabling/disabling and severity overrides
 * - Severity classification (error vs warning)
 *
 * ## When to Use
 *
 * Extend FileValidator when validating:
 * - Text or markdown content
 * - Files that may contain inline disable comments
 * - Content that requires custom parsing beyond JSON schema validation
 *
 * ## Architecture
 *
 * Validators extending FileValidator typically:
 * 1. Read file content
 * 2. Parse inline disable comments with `parseDisableComments()`
 * 3. Optionally validate frontmatter with schema utilities
 * 4. Execute rules with `executeRulesForCategory()`
 * 5. Return aggregated results with `getResult()`
 *
 * ## Rule Execution
 *
 * FileValidator uses category-based rule auto-discovery. Rules are automatically
 * registered with RuleRegistry by category (e.g., 'CLAUDE.md', 'Skills', 'Agents').
 * Call `executeRulesForCategory()` to run all rules for a category without manual imports.
 *
 * ## Examples
 *
 * Validators extending FileValidator:
 * - ClaudeMdValidator - Validates CLAUDE.md files
 * - SkillsValidator - Validates SKILL.md files and scripts
 * - AgentsValidator - Validates AGENT.md files
 * - OutputStylesValidator - Validates output style .md files
 * - CommandsValidator - Validates deprecated commands
 *
 * @example
 * ```typescript
 * class MyValidator extends FileValidator {
 *   async validate(): Promise<ValidationResult> {
 *     const files = await this.findFiles();
 *
 *     for (const file of files) {
 *       const content = await readFileContent(file);
 *
 *       // Parse disable comments
 *       this.parseDisableComments(file, content);
 *
 *       // Execute all rules for this category
 *       await this.executeRulesForCategory('MyCategory', file, content);
 *     }
 *
 *     return this.getResult();
 *   }
 * }
 * ```
 *
 * @see SchemaValidator for JSON config file validation
 */
export abstract class FileValidator {
  protected readonly projectRoot: string;
  protected readonly basePath: string;
  protected readonly selectedFile?: string;
  protected readonly missingPath: boolean = false;
  protected readonly selectedDirectory?: string;
  protected options: BaseValidatorOptions;
  protected issues: ValidationIssue[] = [];
  protected disabledRules: Map<string, DisabledRule[]> = new Map(); // file path -> disabled rules
  protected deprecatedRulesUsed: Map<RuleId, Rule> = new Map(); // Track deprecated rules used
  protected validatedFiles: string[] = []; // Track files for cache invalidation
  protected dependencies = new Set<string>(); // Track referenced paths for cache invalidation
  /** The agents that read each discovered file, keyed by resolved path (see RuleContext.readers) */
  protected fileReaders = new Map<string, readonly TargetAgent[]>();

  /** Config resolver for accessing rule configuration */
  protected configResolver?: ConfigResolver;

  /** Current file being validated (for config resolution) */
  protected currentFile?: string;

  /** Diagnostic collector for warnings and errors from utility components */
  protected diagnostics = new DiagnosticCollector();

  /** Scan metadata for this validator run */
  protected _scanMetadata?: ScanMetadata;

  /**
   * Creates a new validator instance
   * @param options - Validation options
   */
  constructor(options: BaseValidatorOptions = {}) {
    this.options = options;
    this.projectRoot = path.resolve(options.projectRoot ?? process.cwd());
    this.basePath = this.projectRoot;
    if (options.path !== undefined && options.stdinContent === undefined) {
      const target = path.resolve(this.projectRoot, options.path);
      const info = statSync(target, { throwIfNoEntry: false });
      if (info?.isFile()) {
        this.selectedFile = target;
        if (!isWithin(this.projectRoot, target)) this.basePath = path.dirname(target);
      } else if (info?.isDirectory()) {
        this.selectedDirectory = target;
        this.basePath = discoveryRoot(target, this.projectRoot);
      } else {
        this.missingPath = true;
      }
    }
    if (options.workspaceIgnore) {
      this.trackDependency(path.join(options.workspaceIgnore.root, '.gitignore'));
      this.trackDependency(path.join(options.workspaceIgnore.root, '.claudelintignore'));
    }

    // Initialize config resolver if config is provided
    if (options.config) {
      this.configResolver = new ConfigResolver(options.config, this.diagnostics);
    }
  }

  /**
   * Performs validation and returns results
   * @returns Promise resolving to validation results
   */
  abstract validate(): Promise<ValidationResult>;

  /**
   * Check if this validator is running in stdin mode
   */
  protected isStdinMode(): boolean {
    return this.options.stdinContent !== undefined;
  }

  /**
   * Get the virtual file from stdin options, if available
   */
  protected getVirtualFile(): VirtualFile | null {
    if (this.options.stdinContent !== undefined && this.options.stdinFilename) {
      return {
        path: path.resolve(this.projectRoot, this.options.stdinFilename),
        content: this.options.stdinContent,
      };
    }
    return null;
  }

  /**
   * Read a file's content, honouring the virtual (stdin) file when it IS that file.
   *
   * Use this instead of `readFileContent()` for the document under validation. Every
   * schema validator used to reach straight back to disk inside `validateSemantics`, so in
   * stdin mode the SCHEMA saw the supplied content while the RULES saw whatever happened to
   * be on disk at that path -- a blend of two different documents, or an ENOENT if nothing
   * was there. Callers piping content got a silently incomplete result.
   *
   * Secondary files (a skill's shell scripts, a plugin's referenced components) still come
   * from disk: they are not the virtual file, and the path check below keeps them that way.
   */
  protected async readContent(filePath: string): Promise<string> {
    const virtual = this.getVirtualFile();

    if (virtual && virtual.path === path.resolve(this.projectRoot, filePath)) {
      return virtual.content;
    }

    const { readFileContent } = await import('../utils/filesystem/files.js');
    return readFileContent(filePath);
  }

  /** Validate a single document. A broken header must not discard sibling diagnostics. */
  protected async validateMarkdown<T extends z.ZodType>(
    category: RuleCategory,
    file: string,
    content: string,
    schema: T | undefined,
    prefix: string,
    validate?: (data: z.infer<T>) => void
  ): Promise<void> {
    this.setCurrentFile(file);
    this.parseDisableComments(file, content);
    const firstIssue = this.issues.length;
    let result: ValidationResult | undefined;
    if (schema) {
      let parsed;
      try {
        parsed = validateFrontmatterWithSchema(content, schema, file, prefix);
      } catch (error) {
        this.report(formatError(error), file);
        return;
      }
      if (parsed.data) validate?.(parsed.data);
      result = parsed.result;
    }

    await this.executeRulesForCategory(category, file, content);
    if (result) this.mergeSchemaValidationResult(result, firstIssue);
    if (this.options.config?.reportUnusedDisableDirectives) this.reportUnusedDisables(file);
  }

  /** Prefer an actual field diagnostic from this document over the schema fallback. */
  private mergeSchemaValidationResult(result: ValidationResult, firstIssue: number): void {
    const reported = new Set(this.issues.slice(firstIssue).map((issue) => issue.ruleId));
    for (const issue of [...result.errors, ...result.warnings]) {
      if (issue.ruleId) {
        if (reported.has(issue.ruleId)) continue;
        this.report(issue.message, issue.file, issue.line, issue.ruleId, issue);
      } else {
        this.issues.push({ ...issue, defaultSeverity: issue.severity });
      }
    }
  }

  /**
   * Report a validation issue
   *
   * Severity is determined by configuration, not hardcoded.
   *
   * @param message - Issue message describing the problem
   * @param file - File path where the issue occurred
   * @param line - Line number where the issue occurred
   * @param ruleId - Unique identifier for the rule
   * @param options - Additional issue information (fix, explanation, etc.)
   *
   * @example
   * ```typescript
   * this.report(
   *   'File exceeds size limit',
   *   filePath,
   *   undefined,
   *   'size-error',
   *   { fix: 'Split into smaller files' }
   * );
   * ```
   */
  protected report(
    message: string,
    file?: string,
    line?: number,
    ruleId?: RuleId,
    options?: Pick<
      ValidationIssue,
      'fix' | 'explanation' | 'howToFix' | 'autoFix' | 'importLocation'
    >
  ): void {
    // Check inline disable comments
    if (ruleId && this.isRuleDisabledByComment(file, line, ruleId)) {
      return;
    }

    // Check if rule is enabled in config for this specific file
    if (ruleId && this.configResolver && file) {
      if (!this.configResolver.isRuleEnabled(ruleId, file)) {
        return;
      }
    }

    // Store issue without severity - will be determined from config in getResult()
    this.issues.push({
      message,
      file,
      line,
      ruleId,
      ...(options?.importLocation && { importLocation: options.importLocation }),
      fix: options?.fix,
      explanation: options?.explanation,
      howToFix: options?.howToFix,
      autoFix: options?.autoFix,
    });
  }

  /**
   * Check if rule is disabled by inline comment
   * @deprecated Internal method renamed to isRuleDisabledByComment for clarity
   */
  protected isRuleDisabled(file?: string, line?: number, ruleId?: RuleId): boolean {
    return this.isRuleDisabledByComment(file, line, ruleId);
  }

  /**
   * Check if rule is disabled by inline comment (claudelint-disable)
   */
  protected isRuleDisabledByComment(file?: string, line?: number, ruleId?: RuleId): boolean {
    if (!file || !ruleId) {
      return false;
    }

    const disabled = this.disabledRules.get(file) || [];
    for (const rule of disabled) {
      if (rule.ruleId === ruleId || rule.ruleId === 'all') {
        // Check if line is within disabled range
        if (rule.startLine === undefined && rule.endLine === undefined) {
          // File-level disable
          rule.used = true;
          return true;
        }
        if (line !== undefined) {
          if (rule.startLine !== undefined && rule.endLine !== undefined) {
            // Range disable
            if (line >= rule.startLine && line <= rule.endLine) {
              rule.used = true;
              return true;
            }
          } else if (rule.startLine === line) {
            // Single line disable
            rule.used = true;
            return true;
          }
        }
      }
    }
    return false;
  }

  /**
   * Set current file context for config resolution
   *
   * Must be called before accessing rule options or checking if rules are enabled.
   * Typically called at the start of validating each file.
   *
   * @param filePath - Path to the file being validated
   *
   * @example
   * ```typescript
   * for (const file of files) {
   *   this.setCurrentFile(file);
   *   const options = this.getRuleOptions('my-rule');
   *   // ...validate file
   * }
   * ```
   */
  protected setCurrentFile(filePath: string): void {
    this.currentFile = filePath;
  }

  /**
   * Track files that were validated (for cache invalidation)
   *
   * Call this with the list of files discovered by the validator.
   * The file paths will be included in the ValidationResult so the
   * cache can detect when files change.
   *
   * @param files - File paths that were validated
   */
  protected trackValidatedFiles(files: string[]): void {
    files.forEach(trackInput);
    this.validatedFiles.push(...files);
  }

  /** Discovery result, found once per validator instance */
  private discovered?: Promise<string[]>;

  /**
   * The files this validator checks, as discovery finds them. Found once per instance, so
   * the cache can compare it with the files it recorded before running the validator, and
   * validate() reuses the same list.
   */
  discoverFiles(): Promise<string[]> {
    this.discovered ??= withIgnoreOptions(this.options, async () => {
      if (this.missingPath) return [];
      const matches = await this.findFilesToValidate();
      const selected = this.selectedDirectory;
      return selected ? matches.filter((file) => isWithin(selected, file)) : matches;
    });
    return this.discovered;
  }

  /**
   * Find the files this validator checks, without checking them. Validators that discover
   * files override this and call discoverFiles() from validate(). The default finds none,
   * for validators whose result depends only on paths their rules declare with dependsOn.
   */
  protected findFilesToValidate(): Promise<string[]> {
    return Promise.resolve([]);
  }

  /**
   * Track a path the result depends on besides the validated files, such as a file a rule
   * checks exists or a folder whose entries it lists. The cache records whether it exists
   * and when it last changed, so creating, deleting or editing it invalidates the result.
   *
   * @param dependencyPath - File or folder path, which may not exist
   */
  protected trackDependency(dependencyPath: string): void {
    trackInput(dependencyPath);
    this.dependencies.add(path.resolve(dependencyPath));
  }

  /**
   * Mark this validator as skipped (no applicable files found)
   *
   * @param reason - Human-readable reason for skipping
   */
  protected markSkipped(reason: string): void {
    this._scanMetadata = {
      filesScanned: 0,
      filesFound: [],
      skipped: true,
      skipReason: this.missingPath ? 'path not found' : reason,
    };
  }

  /**
   * Mark this validator as having scanned files
   *
   * @param files - File paths that were scanned
   */
  protected markScanned(files: string[]): void {
    this._scanMetadata = {
      filesScanned: files.length,
      filesFound: files,
      skipped: false,
    };
  }

  /**
   * Narrow a set of discovered files to those the VCS reports as changed.
   *
   * The single choke point for --changed / --since. Every validator discovers files its own
   * way, so scoping is applied here, to the RESULT of discovery, rather than pushed into
   * each glob.
   *
   * Returns `files` untouched when no VCS filter is active. Note the difference between an
   * empty `changedFiles` array (VCS says nothing changed -- scan nothing) and `undefined`
   * (no filter -- scan everything); `?? undefined` on the caller side would collapse them.
   *
   * Both sides are resolved to absolute paths before comparison: git speaks in paths
   * relative to the git root, validators in paths relative to cwd, and the two only agree
   * when claudelint happens to run from the root.
   */
  protected scopeToChangedFiles(files: string[]): string[] {
    const changed = this.options.changedFiles;
    if (changed === undefined) {
      return files;
    }

    const changedSet = new Set(changed.map((f) => path.resolve(f)));
    return files.filter((file) => changedSet.has(path.resolve(file)));
  }

  /**
   * Narrow a set of discovered DIRECTORIES to those containing a changed file.
   *
   * Skills are validated as a unit -- a skill directory is more than its SKILL.md, and rules
   * reach into the scripts and reference files beside it. So a skill is in scope when ANY
   * file under it changed, not only when its SKILL.md did. Filtering these by exact path
   * against a file list would match nothing and silently skip every skill.
   */
  protected scopeDirsToChangedFiles(dirs: string[]): string[] {
    const changed = this.options.changedFiles;
    if (changed === undefined) {
      return dirs;
    }

    const changedPaths = filterIgnored(
      changed.map((f) => path.resolve(f)),
      this.basePath,
      this.options
    );
    const ancestors = new Set<string>();
    for (const file of changedPaths) {
      let parent = path.dirname(file);
      // The parent of a filesystem root is itself. Shared parent paths
      // were already indexed the first time a changed file reached them.
      while (!ancestors.has(parent)) {
        ancestors.add(parent);
        parent = path.dirname(parent);
      }
    }
    return dirs.filter((dir) => ancestors.has(path.resolve(dir)));
  }

  /**
   * Check if a rule is enabled in the configuration
   *
   * A rule is enabled if:
   * - No config is provided (all rules enabled by default)
   * - Rule is not configured (defaults to enabled)
   * - Rule is configured with severity "warn" or "error"
   *
   * A rule is disabled if configured with severity "off".
   *
   * @param ruleId - The rule ID to check
   * @returns true if rule is enabled, false if disabled
   *
   * @example
   * ```typescript
   * if (this.isRuleEnabledInConfig('size-error')) {
   *   // Perform validation
   * }
   * ```
   */
  protected isRuleEnabledInConfig(ruleId: RuleId): boolean {
    // If no config resolver, rule is enabled (default behavior)
    if (!this.configResolver || !this.currentFile) {
      return true;
    }

    return this.configResolver.isRuleEnabled(ruleId, this.currentFile);
  }

  /**
   * Get options for a specific rule
   *
   * Returns configured options or default options from rule registry.
   * Options are type-safe when using the generic parameter.
   *
   * @param ruleId - The rule ID
   * @returns Typed options object or undefined
   *
   * @example
   * ```typescript
   * interface SizeErrorOptions {
   *   maxSize?: number;
   * }
   *
   * const options = this.getRuleOptions<SizeErrorOptions>('size-error');
   * const maxSize = options?.maxSize ?? 50000;
   * ```
   */
  protected getRuleOptions<T = Record<string, unknown>>(ruleId: RuleId): T | undefined {
    if (!this.configResolver || !this.currentFile) {
      // Return default options from registry
      const rule = RuleRegistry.get(ruleId);
      return rule?.defaultOptions as T | undefined;
    }

    const options = this.configResolver.getRuleOptions(ruleId, this.currentFile);
    return options[0] as T | undefined;
  }

  protected parseDisableComments(filePath: string, content: string): void {
    this.disabledRules.delete(filePath);
    if (!content.includes('claudelint-')) return;
    const lines = content.split(/\r\n?|\n/);
    const visible = maskCodeBlocks(content).split(/\r\n?|\n/);
    const rules: DisabledRule[] = [];
    const activeDisables: Map<string, { startLine: number; commentLine: number }> = new Map();
    const directive =
      /<!--\s*claudelint-(disable-file|disable-next-line|disable-line|disable|enable)(?:\s+([a-z][a-z0-9-]*))?\s*-->/g;
    for (const [index, line] of lines.entries()) {
      const commentLine = index + 1;
      // Read the exact source. Removing an inline example from a malformed
      // comment can turn it into an all-rules disable. Use the mask only to
      // check whether this comment opener is inside a code example.
      for (const match of line.matchAll(directive)) {
        if (!visible[index].startsWith('<!--', match.index)) continue;
        let start = match.index;
        while (start > 0 && line[start - 1] === '\\') start--;
        if ((match.index - start) % 2 !== 0) continue;
        const [, action, ruleId = 'all'] = match;
        if (action === 'disable-file') {
          rules.push({ ruleId, commentLine, used: false });
        } else if (action === 'disable') {
          if (!activeDisables.has(ruleId))
            activeDisables.set(ruleId, { startLine: commentLine, commentLine });
        } else if (action === 'enable') {
          const active = activeDisables.get(ruleId);
          if (active) {
            rules.push({ ruleId, ...active, endLine: commentLine, used: false });
            activeDisables.delete(ruleId);
          }
        } else {
          const startLine = action === 'disable-next-line' ? commentLine + 1 : commentLine;
          rules.push({ ruleId, startLine, commentLine, used: false });
        }
      }
    }

    // Handle unclosed disable blocks (disable to end of file)
    for (const [ruleId, disable] of activeDisables.entries()) {
      rules.push({
        ruleId,
        startLine: disable.startLine,
        endLine: lines.length,
        commentLine: disable.commentLine,
        used: false,
      });
    }

    if (rules.length > 0) {
      this.disabledRules.set(filePath, rules);
    }
  }

  /**
   * Report unused disable directives
   */
  protected reportUnusedDisables(filePath: string): void {
    const disabled = this.disabledRules.get(filePath) || [];

    for (const rule of disabled) {
      if (!rule.used) {
        const directive =
          rule.startLine === undefined && rule.endLine === undefined
            ? 'claudelint-disable-file'
            : rule.startLine !== undefined && rule.endLine !== undefined
              ? 'claudelint-disable'
              : rule.startLine !== undefined
                ? 'claudelint-disable-next-line or claudelint-disable-line'
                : 'claudelint-disable';

        const ruleIdDisplay = rule.ruleId === 'all' ? '(all rules)' : `'${rule.ruleId}'`;

        // Report as issue with default warning severity (meta-rule, not configurable)
        this.issues.push({
          message: `Unused disable directive for ${ruleIdDisplay}`,
          file: filePath,
          line: rule.commentLine,
          defaultSeverity: 'warning',
          explanation: `This ${directive} comment doesn't suppress any violations`,
          howToFix: 'Remove the unused disable comment',
        });
      }
    }
  }

  /**
   * Get configured severity for a rule
   *
   * @param ruleId - The rule ID to check
   * @param filePath - The file path to resolve config for (optional, uses currentFile if not provided)
   * @returns 'error', 'warn', or 'off'
   */
  protected getSeverityFromConfig(ruleId: RuleId, filePath?: string): 'off' | 'warn' | 'error' {
    const file = filePath || this.currentFile;

    if (!this.configResolver || !file) {
      // No config - use rule's default severity from registry
      const rule = RuleRegistry.get(ruleId);
      return rule?.severity ?? 'error';
    }

    return this.configResolver.getRuleSeverity(ruleId, file);
  }

  /**
   * Compile issues into final validation result
   *
   * Applies severity from configuration to each issue.
   *
   * @returns ValidationResult with errors and warnings
   */
  protected getResult(): ValidationResult {
    const errors: ValidationError[] = [];
    const warnings: ValidationWarning[] = [];

    // Apply config-based severity to all issues
    for (const issue of this.issues) {
      // Determine severity from config, or use defaultSeverity for backward compatibility
      let severity: 'off' | 'warn' | 'error';
      if (issue.ruleId) {
        severity = this.getSeverityFromConfig(issue.ruleId, issue.file);
      } else {
        // No ruleId - use defaultSeverity for backward compatibility
        severity = issue.defaultSeverity === 'warning' ? 'warn' : 'error';
      }

      if (severity === 'off') {
        // Rule is disabled - skip this issue
        continue;
      }

      // Create error or warning based on configured severity
      if (severity === 'error') {
        errors.push({
          ...issue,
          severity: 'error',
        });
      } else if (severity === 'warn') {
        warnings.push({
          ...issue,
          severity: 'warning',
        });
      }
    }

    // Convert deprecated rules Map to array
    const deprecatedRulesUsed: DeprecatedRuleUsage[] = [];
    for (const [ruleId, rule] of this.deprecatedRulesUsed.entries()) {
      const info = getDeprecationInfo(rule);
      if (info) {
        const replacedBy = info.replacedBy
          ? Array.isArray(info.replacedBy)
            ? info.replacedBy
            : [info.replacedBy]
          : undefined;

        deprecatedRulesUsed.push({
          ruleId,
          reason: info.reason,
          replacedBy,
          deprecatedSince: info.deprecatedSince,
          removeInVersion: info.removeInVersion,
          url: info.url,
        });
      }
    }

    // Add diagnostic warnings from utility components
    const diagnosticWarnings = this.diagnostics.getWarnings();
    for (const diagnostic of diagnosticWarnings) {
      warnings.push({
        message: `[${diagnostic.source}] ${diagnostic.message}`,
        severity: 'warning',
        // Include code as ruleId if available
        ...(diagnostic.code && { ruleId: diagnostic.code as RuleId }),
      });
    }

    // Add diagnostic errors from utility components
    const diagnosticErrors = this.diagnostics.getErrors();
    for (const diagnostic of diagnosticErrors) {
      errors.push({
        message: `[${diagnostic.source}] ${diagnostic.message}`,
        severity: 'error',
        // Include code as ruleId if available
        ...(diagnostic.code && { ruleId: diagnostic.code as RuleId }),
      });
    }

    return {
      valid: errors.length === 0,
      errors,
      warnings,
      deprecatedRulesUsed: deprecatedRulesUsed.length > 0 ? deprecatedRulesUsed : undefined,
      validatedFiles:
        this.validatedFiles.length > 0 ? [...new Set(this.validatedFiles)] : undefined,
      dependencies: this.dependencies.size > 0 ? [...this.dependencies].sort() : undefined,
      scanMetadata: this._scanMetadata,
    };
  }

  /**
   * Filter directories by name (optional filter)
   *
   * @param directories - List of directory paths
   * @param filterName - Optional name to filter by
   * @returns Filtered list of directories
   */
  protected filterDirectoriesByName(directories: string[], filterName?: string): string[] {
    if (!filterName) {
      return directories;
    }

    return directories.filter((dir) => path.basename(dir) === filterName);
  }

  /**
   * Execute a Rule object on a file
   *
   * Executes an ESLint-style rule with proper config resolution, option handling,
   * and exception handling. Rules validate content and call context.report().
   *
   * @param rule - The Rule object to execute
   * @param filePath - Path to file being validated
   * @param fileContent - Content of file being validated
   *
   * @example
   * ```typescript
   * import { rule as sizeErrorRule } from '../rules/claude-md/size-error';
   *
   * async validate() {
   *   for (const file of files) {
   *     const content = await readFileContent(file);
   *     await this.executeRule(sizeErrorRule, file, content);
   *   }
   * }
   * ```
   */
  protected async executeRule(
    rule: {
      meta: { id: RuleId };
      validate: (context: {
        filePath: string;
        fileContent: string;
        options: Record<string, unknown>;
        targets?: readonly TargetAgent[];
        report: (issue: {
          message: string;
          line?: number;
          importLocation?: ValidationIssue['importLocation'];
          fix?: string;
          explanation?: string;
          howToFix?: string;
          autoFix?: AutoFix;
        }) => void;
      }) => Promise<void> | void;
    },
    filePath: string,
    fileContent: string
  ): Promise<void> {
    // Set current file for config resolution
    this.setCurrentFile(filePath);

    // Check if rule is enabled in config
    if (!this.isRuleEnabledInConfig(rule.meta.id)) {
      return;
    }

    // Track if this rule is deprecated (cast to full Rule type for deprecation helpers)
    const fullRule = rule as Rule;
    if (isRuleDeprecated(fullRule)) {
      this.deprecatedRulesUsed.set(rule.meta.id, fullRule);
    }

    // Get rule options from config (or defaults)
    const options = this.getRuleOptions<Record<string, unknown>>(rule.meta.id) || {};

    // Create context for the rule with lazy-computed pre-parsed fields
    let cachedFrontmatter: Record<string, unknown> | undefined | null = null;
    let cachedBodyContent: string | undefined | null = null;
    let cachedContentWithoutCode: string | undefined | null = null;

    const context = {
      filePath,
      fileContent,
      options,
      projectRoot: this.projectRoot,
      isVirtual: this.isStdinMode(),
      targets: resolveTargets(this.options.config),
      dependsOn: (dependencyPath: string) => this.trackDependency(dependencyPath),
      readers: this.fileReaders.get(path.resolve(filePath)),
      report: (issue: {
        message: string;
        line?: number;
        importLocation?: ValidationIssue['importLocation'];
        fix?: string;
        explanation?: string;
        howToFix?: string;
        autoFix?: AutoFix;
      }) => {
        // Auto-populate explain fields from rule metadata when not explicitly set
        // Tier 2 (--explain): use terse rationale, fall back to summary
        const docs = (rule as Rule).meta?.docs;
        const explanation = issue.explanation || docs?.rationale || docs?.summary;
        const howToFix = issue.howToFix || docs?.howToFix;

        // Report issue using existing FileValidator.report()
        this.report(issue.message, filePath, issue.line, rule.meta.id, {
          fix: issue.fix,
          importLocation: issue.importLocation,
          explanation,
          howToFix,
          autoFix: issue.autoFix && bindFix(issue.autoFix, filePath, fileContent),
        });
      },
      get frontmatter(): Record<string, unknown> | undefined {
        if (cachedFrontmatter === null) {
          const result = extractFrontmatter(fileContent);
          cachedFrontmatter =
            result.frontmatter && typeof result.frontmatter === 'object'
              ? result.frontmatter
              : undefined;
        }
        return cachedFrontmatter ?? undefined;
      },
      get bodyContent(): string | undefined {
        if (cachedBodyContent === null) {
          const body = extractBodyContent(fileContent);
          cachedBodyContent = body || undefined;
        }
        return cachedBodyContent ?? undefined;
      },
      get contentWithoutCode(): string | undefined {
        if (cachedContentWithoutCode === null) {
          cachedContentWithoutCode = stripCodeBlocks(fileContent);
        }
        return cachedContentWithoutCode ?? undefined;
      },
    };

    // Execute the rule's validate function
    try {
      await rule.validate(context);
    } catch (error) {
      // Re-throw rule execution errors (operational errors, not validation issues)
      throw new Error(`Rule '${rule.meta.id}' failed: ${formatError(error)}`, { cause: error });
    }
  }

  /**
   * Execute all rules for a specific category on a file
   *
   * This method discovers rules via RuleRegistry and executes them all automatically.
   * Respects config for enabling/disabling and severity overrides.
   *
   * This is the recommended pattern - validators should use category-based
   * execution instead of manually importing and executing individual rules.
   *
   * @param category - Rule category (e.g., 'CLAUDE.md', 'Skills', 'MCP')
   * @param filePath - Path to file being validated
   * @param fileContent - Content of file being validated
   *
   * @example
   * ```typescript
   * async validate() {
   *   const files = await this.findFiles();
   *
   *   for (const file of files) {
   *     const content = await readFileContent(file);
   *     // Executes ALL rules for this category automatically
   *     await this.executeRulesForCategory('MCP', file, content);
   *   }
   *
   *   return this.getResult();
   * }
   * ```
   */
  protected async executeRulesForCategory(
    category: RuleCategory,
    filePath: string,
    fileContent: string
  ): Promise<void> {
    // Discover all rules for this category from RuleRegistry
    const rules = RuleRegistry.getRulesByCategory(category);

    // Execute each rule
    for (const rule of rules) {
      await this.executeRule(rule, filePath, fileContent);
    }
  }
}
