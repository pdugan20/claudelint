import { resolve } from 'path';
import type { AutoFix } from '../../validators/file-validator';

// Keep the snapshot out of JSON diagnostics and the public rule authoring API.
const sources = new WeakMap<AutoFix, string>();

export function bindFix(fix: AutoFix, file: string, source: string): AutoFix | undefined {
  if (resolve(fix.filePath) !== resolve(file)) return undefined;
  const edit = { ...fix, filePath: file };
  sources.set(edit, source);
  return edit;
}

/** Apply nonoverlapping edits against the same immutable input in both the CLI and API. */
export function applyEdits(file: string, source: string, fixes: AutoFix[]) {
  const failed: { fix: AutoFix; error: string }[] = [];
  const applied: AutoFix[] = [];
  const sorted = [...fixes].sort((a, b) => a.range[0] - b.range[0] || a.range[1] - b.range[1]);
  let output = '';
  let position = 0;
  for (const fix of sorted) {
    const [start, end] = fix.range;
    if (resolve(fix.filePath) !== resolve(file)) {
      failed.push({ fix, error: 'Fix targets another file' });
    } else if (sources.has(fix) && sources.get(fix) !== source) {
      failed.push({ fix, error: `${file} changed after validation. Run claudelint again.` });
    } else if (
      !Number.isInteger(start) ||
      !Number.isInteger(end) ||
      start < 0 ||
      start > end ||
      end > source.length
    ) {
      failed.push({ fix, error: `Invalid range [${start}, ${end}] for ${file}` });
    } else if (start < position) {
      failed.push({ fix, error: 'Fix overlaps with a previously applied fix' });
    } else if (source.slice(start, end) !== fix.text) {
      output += source.slice(position, start) + fix.text;
      position = end;
      applied.push(fix);
    }
  }
  return { output: output + source.slice(position), applied, failed };
}
