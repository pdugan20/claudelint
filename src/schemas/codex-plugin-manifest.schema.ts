/**
 * Schema for a plugin's OpenAI-specific settings. They live in the root manifest's
 * `extensions["com.openai"]` object, or, for existing packages, in the compatibility
 * manifest `.codex-plugin/plugin.json`. When the inline object exists it replaces the
 * compatibility manifest; the two aren't merged.
 *
 * Source: https://developers.openai.com/plugins/build/plugins ("Add OpenAI-specific
 * metadata", "Path rules", "Bundled MCP servers and lifecycle hooks"), snapshotted in
 * docs-baseline/codex-plugins.md. Published plugins use fields the page doesn't list, such as
 * `publicationPolicy` and `interface.supportURL`, so both levels accept other keys and only
 * the documented ones are type-checked.
 */

import { z } from 'zod';

/** A hooks value: one path, several paths, an inline hooks object, or several objects. */
const HooksSettingSchema = z.union([
  z.string(),
  z.array(z.string()),
  z.record(z.string(), z.unknown()),
  z.array(z.record(z.string(), z.unknown())),
]);

export const CodexPluginInterfaceSchema = z
  .object({
    displayName: z.string().optional(),
    shortDescription: z.string().optional(),
    longDescription: z.string().optional(),
    developerName: z.string().optional(),
    category: z.string().optional(),
    capabilities: z.array(z.string()).optional(),
    websiteURL: z.string().optional(),
    privacyPolicyURL: z.string().optional(),
    termsOfServiceURL: z.string().optional(),
    defaultPrompt: z.array(z.string()).optional(),
    brandColor: z.string().optional(),
    composerIcon: z.string().optional(),
    logo: z.string().optional(),
  })
  .passthrough();

/** Settings in `extensions["com.openai"]`. */
export const CodexPluginSettingsSchema = z
  .object({
    apps: z.string().optional(),
    hooks: HooksSettingSchema.optional(),
    onboardingSkill: z.string().optional(),
    interface: CodexPluginInterfaceSchema.optional(),
  })
  .passthrough();

/**
 * `.codex-plugin/plugin.json`. It repeats the plugin's identity and, before portable
 * manifests, located skills and MCP servers itself.
 */
export const CodexPluginManifestSchema = CodexPluginSettingsSchema.extend({
  name: z.string().optional(),
  version: z.string().optional(),
  description: z.string().optional(),
  author: z
    .object({
      name: z.string().optional(),
      email: z.string().optional(),
      url: z.string().optional(),
    })
    .passthrough()
    .optional(),
  homepage: z.string().optional(),
  repository: z.string().optional(),
  license: z.string().optional(),
  keywords: z.array(z.string()).optional(),
  skills: z.string().optional(),
  mcpServers: z.string().optional(),
}).passthrough();

export type CodexPluginSettings = z.infer<typeof CodexPluginSettingsSchema>;

/** Top-level settings whose string values are paths inside the plugin. */
export const CODEX_PLUGIN_PATH_FIELDS = [
  'skills',
  'mcpServers',
  'apps',
  'onboardingSkill',
] as const;

/** Interface settings whose values are image paths inside the plugin. */
export const CODEX_PLUGIN_IMAGE_FIELDS = [
  'composerIcon',
  'composerIconDark',
  'logo',
  'logoDark',
] as const;
