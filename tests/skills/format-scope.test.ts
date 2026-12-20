import { readFileSync } from 'fs';
import { join } from 'path';
import {
  CLAUDE_MD_PATTERNS,
  FORMATTABLE_MARKDOWN,
  FORMATTABLE_JSON,
  FORMATTABLE_YAML,
  FORMATTABLE_SHELL,
} from '../../src/utils/filesystem/patterns';

it('keeps the formatting skill’s static file lists in sync with discovery', () => {
  const doc = readFileSync(join(__dirname, '../../skills/format-agent-files/SKILL.md'), 'utf8');
  const scope = doc.split('## What Gets Formatted')[1].split('## Examples')[0];
  const paths = [...scope.matchAll(/^- `([^`]+)`\s*$/gm)].map(([, path]) => path);
  const patterns = [
    ...CLAUDE_MD_PATTERNS,
    ...FORMATTABLE_MARKDOWN,
    ...FORMATTABLE_JSON,
    ...FORMATTABLE_YAML,
    ...FORMATTABLE_SHELL,
  ];
  expect(paths.sort()).toEqual(patterns.sort());
  expect(scope).toContain('AGENTS.md');
  expect(scope).toContain('AGENTS.override.md');
});
