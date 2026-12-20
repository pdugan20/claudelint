/**
 * Tests for SARIF formatter
 */

import { join } from 'path';
import { fileURLToPath, pathToFileURL } from 'url';
import packageJson from '../../package.json';
import { toSarif } from '../../src/utils/reporting/sarif';
import { ValidationResult } from '../../src/validators/file-validator';

describe('SARIF Formatter', () => {
  it.each([
    ['doc #1/50%? \u{1F4CA}.md', 'doc%20%231/50%25%3F%20%F0%9F%93%8A.md'],
    ['dir/100%20.md', 'dir/100%2520.md'],
    ['file:colon.md', 'file%3Acolon.md'],
    ['C:\\Users\\dev\\doc #1.md', 'file:///C:/Users/dev/doc%20%231.md'],
    ['\\\\server\\share\\doc #1.md', 'file://server/share/doc%20%231.md'],
  ])('encodes the primary and related SARIF URIs for %s', (file, uri) => {
    const error = {
      message: 'missing',
      file,
      line: 1,
      severity: 'error' as const,
      importLocation: { file, line: 4 },
    };
    const out = JSON.parse(
      toSarif([{ validator: 'Claude', result: { valid: false, errors: [error], warnings: [] } }])
    );
    const issue = out.runs[0].results[0];
    expect(issue.locations[0].physicalLocation.artifactLocation.uri).toBe(uri);
    expect(issue.relatedLocations[0].physicalLocation.artifactLocation.uri).toBe(uri);
  });

  it.each(['a\uD800.md', 'd\uDFFF.md', '\\\\bad host\\share\\doc #1.md', '\\\\server'])(
    'omits only unencodable primary or related locations for %s',
    (invalid) => {
      const error = (file: string, related: string) => ({
        message: 'missing',
        file,
        severity: 'error' as const,
        importLocation: { file: related, line: 2 },
      });
      const errors = [error(invalid, 'b.md'), error('c.md', invalid)];
      const report = toSarif([
        { validator: 'Claude', result: { valid: false, errors, warnings: [] } },
      ]);
      const [first, second] = JSON.parse(report).runs[0].results;
      expect(first.locations).toBeUndefined();
      expect(first.relatedLocations[0].physicalLocation.artifactLocation.uri).toBe('b.md');
      expect(second.locations[0].physicalLocation.artifactLocation.uri).toBe('c.md');
      expect(second.relatedLocations).toBeUndefined();
    }
  );

  it('keeps similarly named siblings distinct from children', () => {
    const file = join(process.cwd() + '2', 'dir #1', 'CLAUDE.md');
    const issue = { message: 'missing', file, line: 2, severity: 'error' as const };
    const results = [
      { validator: 'Claude', result: { valid: false, errors: [issue], warnings: [] } },
    ];
    const out = JSON.parse(toSarif(results));
    const uri = out.runs[0].results[0].locations[0].physicalLocation.artifactLocation.uri;
    expect(uri).toBe(pathToFileURL(file).href);
    expect(fileURLToPath(uri)).toBe(file);
  });

  it('gives the nested import a related source location', () => {
    const error = {
      message: 'Missing file',
      file: 'CLAUDE.md',
      line: 2,
      severity: 'error' as const,
      importLocation: { file: 'child.md', line: 3 },
    };
    const out = JSON.parse(
      toSarif([{ validator: 'Claude', result: { valid: false, errors: [error], warnings: [] } }])
    );
    expect(out.runs[0].results[0].relatedLocations[0].physicalLocation).toEqual({
      artifactLocation: { uri: 'child.md' },
      region: { startLine: 3 },
    });
  });
  it('defaults to the installed version when called by the CLI', () => {
    expect(JSON.parse(toSarif([])).runs[0].tool.driver.version).toBe(packageJson.version);
  });

  it('should produce valid SARIF v2.1.0 structure', () => {
    const results: Array<{ validator: string; result: ValidationResult }> = [];

    const output = JSON.parse(toSarif(results, '1.0.0'));

    expect(output.$schema).toContain('sarif-schema-2.1.0');
    expect(output.version).toBe('2.1.0');
    expect(output.runs).toHaveLength(1);
    expect(output.runs[0].tool.driver.name).toBe('claudelint');
    expect(output.runs[0].tool.driver.version).toBe('1.0.0');
    expect(output.runs[0].results).toEqual([]);
    expect(output.runs[0].tool.driver.rules).toEqual([]);
  });

  it('should include errors with correct level', () => {
    const results = [
      {
        validator: 'Skills',
        result: {
          valid: false,
          errors: [
            {
              message: 'Missing shebang line',
              file: '/project/skills/deploy/deploy.sh',
              line: 1,
              severity: 'error' as const,
              ruleId: 'skill-missing-shebang' as const,
            },
          ],
          warnings: [],
        },
      },
    ];

    const output = JSON.parse(toSarif(results, '1.0.0'));

    expect(output.runs[0].results).toHaveLength(1);
    const result = output.runs[0].results[0];
    expect(result.ruleId).toBe('skill-missing-shebang');
    expect(result.level).toBe('error');
    expect(result.message.text).toBe('Missing shebang line');
    expect(result.locations).toHaveLength(1);
    expect(result.locations[0].physicalLocation.region.startLine).toBe(1);
  });

  it('should include warnings with correct level', () => {
    const results = [
      {
        validator: 'Skills',
        result: {
          valid: true,
          errors: [],
          warnings: [
            {
              message: 'Body exceeds 500 lines',
              file: '/project/skills/deploy/SKILL.md',
              severity: 'warning' as const,
              ruleId: 'skill-body-too-long' as const,
            },
          ],
        },
      },
    ];

    const output = JSON.parse(toSarif(results, '1.0.0'));

    expect(output.runs[0].results).toHaveLength(1);
    const result = output.runs[0].results[0];
    expect(result.level).toBe('warning');
    expect(result.ruleId).toBe('skill-body-too-long');
  });

  it('should register unique rules in driver.rules', () => {
    const results = [
      {
        validator: 'Skills',
        result: {
          valid: false,
          errors: [
            {
              message: 'Error 1',
              severity: 'error' as const,
              ruleId: 'skill-name' as const,
            },
            {
              message: 'Error 2',
              severity: 'error' as const,
              ruleId: 'skill-name' as const,
            },
          ],
          warnings: [
            {
              message: 'Warn 1',
              severity: 'warning' as const,
              ruleId: 'skill-description' as const,
            },
          ],
        },
      },
    ];

    const output = JSON.parse(toSarif(results, '1.0.0'));

    // 2 unique rules, not 3
    expect(output.runs[0].tool.driver.rules).toHaveLength(2);
    expect(output.runs[0].tool.driver.rules.map((r: { id: string }) => r.id)).toEqual([
      'skill-name',
      'skill-description',
    ]);
    // 3 results total
    expect(output.runs[0].results).toHaveLength(3);
  });

  it('should handle results from multiple validators', () => {
    const results = [
      {
        validator: 'Skills',
        result: {
          valid: false,
          errors: [
            {
              message: 'Skill error',
              severity: 'error' as const,
              ruleId: 'skill-name' as const,
            },
          ],
          warnings: [],
        },
      },
      {
        validator: 'CLAUDE.md',
        result: {
          valid: false,
          errors: [
            {
              message: 'Size error',
              severity: 'error' as const,
              ruleId: 'claude-md-size' as const,
            },
          ],
          warnings: [],
        },
      },
    ];

    const output = JSON.parse(toSarif(results, '1.0.0'));

    expect(output.runs[0].results).toHaveLength(2);
    expect(output.runs[0].tool.driver.rules).toHaveLength(2);
  });

  it('should handle issues without file location', () => {
    const results = [
      {
        validator: 'Skills',
        result: {
          valid: false,
          errors: [
            {
              message: 'No file',
              severity: 'error' as const,
              ruleId: 'skill-name' as const,
            },
          ],
          warnings: [],
        },
      },
    ];

    const output = JSON.parse(toSarif(results, '1.0.0'));

    const result = output.runs[0].results[0];
    expect(result.locations).toBeUndefined();
  });

  it('should handle issues without ruleId', () => {
    const results = [
      {
        validator: 'Skills',
        result: {
          valid: false,
          errors: [
            {
              message: 'Unknown rule error',
              severity: 'error' as const,
            },
          ],
          warnings: [],
        },
      },
    ];

    const output = JSON.parse(toSarif(results, '1.0.0'));

    const result = output.runs[0].results[0];
    expect(result.ruleId).toBe('unknown');
  });
});
