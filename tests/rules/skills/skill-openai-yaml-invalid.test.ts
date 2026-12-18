/**
 * Tests for skill-openai-yaml-invalid
 */

import { ClaudeLintRuleTester } from '../../helpers/rule-tester';
import { rule as invalid } from '../../../src/rules/skills/skill-openai-yaml-invalid';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'fs';
import { tmpdir } from 'os';
import { join } from 'path';

const ruleTester = new ClaudeLintRuleTester();

const DOCUMENTED_EXAMPLE = [
  'interface:',
  '  display_name: "Optional user-facing name"',
  '  short_description: "Optional user-facing description"',
  '  icon_small: "./assets/small-logo.svg"',
  '  icon_large: "./assets/large-logo.png"',
  '  brand_color: "#3B82F6"',
  '  default_prompt: "Optional surrounding prompt to use the skill with"',
  '',
  'policy:',
  '  allow_implicit_invocation: false',
  '',
  'dependencies:',
  '  tools:',
  '    - type: "mcp"',
  '      value: "openaiDeveloperDocs"',
  '      description: "OpenAI Docs MCP server"',
  '      transport: "streamable_http"',
  '      url: "https://developers.openai.com/mcp"',
].join('\n');

describe('skill-openai-yaml-invalid', () => {
  let skillDir: string;
  let filePath: string;

  beforeEach(() => {
    skillDir = join(mkdtempSync(join(tmpdir(), 'claudelint-openai-yaml-')), 'notes');
    mkdirSync(join(skillDir, 'agents'), { recursive: true });
    mkdirSync(join(skillDir, 'assets'));
    writeFileSync(join(skillDir, 'assets', 'small-logo.svg'), '<svg/>');
    writeFileSync(join(skillDir, 'assets', 'large-logo.png'), '');
    filePath = join(skillDir, 'agents', 'openai.yaml');
  });

  afterEach(() => {
    rmSync(join(skillDir, '..'), { recursive: true, force: true });
  });

  it("accepts Codex's documented example and empty files", async () => {
    await ruleTester.run('skill-openai-yaml-invalid', invalid, {
      valid: [
        { filePath, content: DOCUMENTED_EXAMPLE },
        { filePath, content: '' },
        { filePath: join(skillDir, 'SKILL.md'), content: 'policy: [' },
      ],
      invalid: [],
    });
  });

  it('reports invalid YAML, wrong types and missing icons', async () => {
    await ruleTester.run('skill-openai-yaml-invalid', invalid, {
      valid: [],
      invalid: [
        { filePath, content: 'policy: [', errors: [{ message: 'Invalid YAML' }] },
        {
          filePath,
          content: 'policy:\n  allow_implicit_invocation: "no"',
          errors: [{ message: 'policy.allow_implicit_invocation' }],
        },
        {
          filePath,
          content: 'dependencies:\n  tools: github',
          errors: [{ message: 'dependencies.tools' }],
        },
        {
          filePath,
          content: 'interface:\n  icon_small: "./assets/missing.svg"',
          errors: [
            { message: 'interface.icon_small points to a missing file: ./assets/missing.svg' },
          ],
        },
      ],
    });
  });
});
