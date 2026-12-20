/**
 * SARIF (Static Analysis Results Interchange Format) formatter
 *
 * Outputs lint results in SARIF v2.1.0 format for integration with
 * GitHub Code Scanning, VS Code SARIF Viewer, and other SARIF tools.
 *
 * @packageDocumentation
 * @see https://docs.oasis-open.org/sarif/sarif/v2.1.0/sarif-v2.1.0.html
 */

import { sarifResult, serializeSarif } from '../../utils/reporting/sarif';
import { BaseFormatter } from '../formatter';
import { LintResult } from '../types';

/** SARIF v2.1.0 formatter for the programmatic API. */
export class SarifFormatter extends BaseFormatter {
  /** Format lint results as SARIF v2.1.0 JSON. */
  format(results: LintResult[]): string {
    const issues = results.flatMap(({ filePath, messages }) =>
      messages.map((message) =>
        sarifResult({ ...message, file: filePath }, message.severity, this.options.cwd)
      )
    );
    return serializeSarif(issues);
  }
}
