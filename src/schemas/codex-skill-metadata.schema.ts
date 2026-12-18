/**
 * Schema for a skill's agents/openai.yaml, which sets how ChatGPT and Codex present the
 * skill, whether Codex may invoke it implicitly, and the tools it depends on.
 *
 * Source: https://learn.chatgpt.com/docs/build-skills ("Optional metadata"), snapshotted in
 * docs-baseline/codex-skills.md. The docs show every field in one example and mark none as
 * required, so every field is optional. tests/upstream/codex-skill-metadata-keys.test.ts
 * checks the modeled keys against that example in both directions.
 */

import { z } from 'zod';

export const CodexSkillMetadataSchema = z.object({
  interface: z
    .object({
      display_name: z.string().optional(),
      short_description: z.string().optional(),
      icon_small: z.string().optional(),
      icon_large: z.string().optional(),
      brand_color: z.string().optional(),
      default_prompt: z.string().optional(),
    })
    .optional(),
  policy: z
    .object({
      allow_implicit_invocation: z.boolean().optional(),
    })
    .optional(),
  dependencies: z
    .object({
      tools: z
        .array(
          z.object({
            type: z.string().optional(),
            value: z.string().optional(),
            description: z.string().optional(),
            transport: z.string().optional(),
            url: z.string().optional(),
          })
        )
        .optional(),
    })
    .optional(),
});

export type CodexSkillMetadata = z.infer<typeof CodexSkillMetadataSchema>;

/** Whether a path is a skill's agents/openai.yaml. */
export function isCodexSkillMetadataPath(filePath: string): boolean {
  return /(^|[\\/])agents[\\/]openai\.yaml$/.test(filePath);
}
