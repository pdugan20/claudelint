/**
 * Tests for skill-openai-yaml-unknown-keys
 */

import { ClaudeLintRuleTester } from '../../helpers/rule-tester';
import { rule as unknownKeys } from '../../../src/rules/skills/skill-openai-yaml-unknown-keys';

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

describe('skill-openai-yaml-unknown-keys', () => {
  const filePath = '/test/.agents/skills/notes/agents/openai.yaml';

  it("accepts Codex's documented example", async () => {
    await ruleTester.run('skill-openai-yaml-unknown-keys', unknownKeys, {
      valid: [{ filePath, content: DOCUMENTED_EXAMPLE }],
      invalid: [],
    });
  });

  it('reports unknown keys at any depth', async () => {
    await ruleTester.run('skill-openai-yaml-unknown-keys', unknownKeys, {
      valid: [],
      invalid: [
        {
          filePath,
          content:
            'interface:\n  brand_colour: "#fff"\npolicy:\n  allow_implicit_invokation: false\n' +
            'dependencies:\n  tools:\n    - type: mcp\n      transportt: http\nextra: 1',
          errors: [
            { message: '"interface.brand_colour"' },
            { message: '"policy.allow_implicit_invokation"' },
            { message: '"dependencies.tools.*.transportt"' },
            { message: '"extra"' },
          ],
        },
      ],
    });
  });
});
