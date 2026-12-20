/**
 * SARIF (Static Analysis Results Interchange Format) Formatter
 *
 * Outputs validation results in SARIF v2.1.0 format for:
 * - GitHub Code Scanning (inline PR annotations)
 * - VS Code SARIF Viewer
 * - Other SARIF-compatible tools
 *
 * @see https://docs.oasis-open.org/sarif/sarif/v2.1.0/sarif-v2.1.0.html
 */

import { posix, win32 } from 'path';
import { pathToFileURL } from 'url';
import { artifactPath, usesWindowsPaths } from '../filesystem/paths';
import packageJson from '../../../package.json';
import type { ValidationResult } from '../../validators/file-validator';

/**
 * SARIF severity levels
 */
type SarifLevel = 'error' | 'warning' | 'note' | 'none';

/**
 * Minimal SARIF types for output generation
 */
interface SarifResult {
  ruleId: string;
  level: SarifLevel;
  message: { text: string };
  relatedLocations?: SarifResult['locations'];
  locations?: Array<{
    physicalLocation: {
      artifactLocation: { uri: string };
      region?: { startLine: number; startColumn?: number };
    };
  }>;
}

interface SarifRule {
  id: string;
  shortDescription?: { text: string };
  helpUri?: string;
  defaultConfiguration?: { level: SarifLevel };
}

interface SarifRun {
  tool: {
    driver: {
      name: string;
      version: string;
      informationUri: string;
      rules: SarifRule[];
    };
  };
  results: SarifResult[];
}

interface SarifLog {
  $schema: string;
  version: string;
  runs: SarifRun[];
}

/**
 * Convert validation results to SARIF format
 *
 * @param results - Array of validator results with names
 * @param version - claudelint version string
 * @returns SARIF JSON string
 */
export function toSarif(
  results: Array<{ validator: string; result: ValidationResult }>,
  version: string = packageJson.version
): string {
  const sarifResults: SarifResult[] = [];
  for (const { result } of results) {
    for (const error of result.errors) sarifResults.push(sarifResult(error, 'error'));
    for (const warning of result.warnings) sarifResults.push(sarifResult(warning, 'warning'));
  }
  return serializeSarif(sarifResults, version);
}

/** Share the same rule metadata and result format between the CLI and API. */
export function serializeSarif(sarifResults: SarifResult[], version = packageJson.version): string {
  const ruleMap = new Map<string, SarifRule>();
  for (const { ruleId, level } of sarifResults) ensureRule(ruleMap, ruleId, level);

  const sarif: SarifLog = {
    $schema:
      'https://raw.githubusercontent.com/oasis-tcs/sarif-spec/main/sarif-2.1/schema/sarif-schema-2.1.0.json',
    version: '2.1.0',
    runs: [
      {
        tool: {
          driver: {
            name: 'claudelint',
            version,
            informationUri: 'https://www.npmjs.com/package/claude-code-lint',
            rules: Array.from(ruleMap.values()),
          },
        },
        results: sarifResults,
      },
    ],
  };

  return JSON.stringify(sarif, null, 2);
}

/**
 * Ensure a rule exists in the rule map
 */
function ensureRule(ruleMap: Map<string, SarifRule>, ruleId: string, level: SarifLevel): void {
  if (!ruleMap.has(ruleId)) {
    ruleMap.set(ruleId, {
      id: ruleId,
      defaultConfiguration: { level },
    });
  }
}

interface SourceLocation {
  file?: string;
  line?: number;
  column?: number;
}

interface SarifIssue extends SourceLocation {
  ruleId?: string | null;
  message: string;
  importLocation?: SourceLocation;
}

export function sarifResult(issue: SarifIssue, level: SarifLevel, cwd?: string): SarifResult {
  return {
    ruleId: issue.ruleId || 'unknown',
    level,
    message: { text: issue.message },
    locations: locations(issue, cwd),
    relatedLocations: locations(issue.importLocation, cwd),
  };
}

function locations(source?: SourceLocation, cwd?: string): SarifResult['locations'] {
  if (!source?.file) return undefined;
  const uri = normalizeUri(source.file, cwd);
  if (!uri) return undefined;
  const { line, column } = source;
  const region = line ? { startLine: line, ...(column ? { startColumn: column } : {}) } : undefined;
  return [{ physicalLocation: { artifactLocation: { uri }, region } }];
}

/** Encode filenames once. A virtual path may contain an unpaired surrogate
 * or an invalid UNC host. Keep the result even when that location has no URI. */
function normalizeUri(filePath: string, cwd?: string): string | undefined {
  const file = artifactPath(filePath, cwd);
  const windows = usesWindowsPaths(filePath, cwd);
  const paths = windows ? win32 : posix;
  if (/[\uD800-\uDFFF]/u.test(file)) return undefined;
  if (windows && /^[\\/]{2}/.test(file)) {
    // Some versions of Node abort on invalid UNC hosts in pathToFileURL.
    // Parse the authority as part of the URL so invalid hosts are recoverable.
    const [host, ...segments] = file.slice(2).split(/[\\/]/);
    if (!host || !segments[0]) return undefined;
    try {
      return new URL(
        'file://' + encodeURIComponent(host) + '/' + segments.map(encodeURIComponent).join('/')
      ).href;
    } catch {
      return undefined;
    }
  }
  if (paths.isAbsolute(file)) return pathToFileURL(file, { windows }).href;
  return file
    .split(windows ? /[\\/]/ : '/')
    .map(encodeURIComponent)
    .join('/');
}
