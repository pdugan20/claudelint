/**
 * Schema for a portable plugin manifest: the root `plugin.json` defined by the Agent Plugins
 * specification. Its `$schema` field names the specification version it targets.
 *
 * Source: https://agent-plugins.org/specification (sections 5.2 to 5.6), snapshotted in
 * docs-baseline/agent-plugins-specification.md, and the official JSON schemas at
 * https://agent-plugins.org/schemas/<version>/plugin.schema.json. Copies of those schemas in
 * tests/upstream/fixtures/agent-plugins/ are compared with these Zod schemas by
 * tests/upstream/agent-plugins-keys.test.ts.
 *
 * The specification says clients report and ignore unrecognized top-level properties, then
 * validate the rest. So these schemas strip unknown keys, and a separate rule reports them.
 */

import { z } from 'zod';

/** Specification versions claudelint models, oldest first. */
export const AGENT_PLUGINS_VERSIONS = ['1.0.0', '1.1.0'] as const;
export type AgentPluginsVersion = (typeof AGENT_PLUGINS_VERSIONS)[number];

const SCHEMA_ID = /^https:\/\/agent-plugins\.org\/schemas\/(\d+\.\d+\.\d+)\/plugin\.schema\.json$/;

/** The canonical `$schema` identifier for a specification version. */
export function agentPluginsSchemaId(version: string): string {
  return `https://agent-plugins.org/schemas/${version}/plugin.schema.json`;
}

/**
 * The specification version a `$schema` value names, or undefined when the value isn't a
 * canonical plugin manifest schema identifier.
 */
export function agentPluginsVersionOf(schemaId: unknown): string | undefined {
  return typeof schemaId === 'string' ? SCHEMA_ID.exec(schemaId)?.[1] : undefined;
}

/** Whether a version is newer than every version claudelint models. */
export function isNewerAgentPluginsVersion(version: string): boolean {
  const latest = AGENT_PLUGINS_VERSIONS[AGENT_PLUGINS_VERSIONS.length - 1];
  const [a, b] = [version, latest].map((v) => v.split('.').map(Number));
  for (let i = 0; i < 3; i++) {
    if (a[i] !== b[i]) return a[i] > b[i];
  }
  return false;
}

/** Plugin names: 1 to 64 lowercase letters, digits, hyphens and periods (section 5.5). */
const PLUGIN_NAME = /^(?!.*(?:--|\.\.))[a-z0-9](?:[a-z0-9.-]*[a-z0-9])?$/;

const shared = {
  name: z
    .string()
    .min(1)
    .max(64)
    .regex(
      PLUGIN_NAME,
      'Use lowercase letters, digits, hyphens and periods, start and end with a letter or digit, and no "--" or ".."'
    ),
  version: z.string().optional(),
  description: z.string().optional(),
  author: z
    .object({
      name: z.string().optional(),
      email: z.string().optional(),
      url: z.string().optional(),
    })
    .strict()
    .optional(),
  homepage: z.string().optional(),
  repository: z.string().optional(),
  license: z.string().optional(),
  keywords: z.array(z.string()).optional(),
  extensions: z.record(z.string(), z.record(z.string(), z.unknown())).optional(),
};

const additions110 = {
  displayName: z.string().optional(),
  privacyPolicyUrl: z.string().optional(),
  termsOfServiceUrl: z.string().optional(),
};

function manifestSchema<V extends AgentPluginsVersion>(version: V) {
  return z.object({ $schema: z.literal(agentPluginsSchemaId(version)), ...shared });
}

/** Agent Plugins 1.0.0 manifest. */
export const AgentPluginManifest100Schema = manifestSchema('1.0.0');

/** Agent Plugins 1.1.0 manifest, which adds displayName and two policy URLs. */
export const AgentPluginManifest110Schema = manifestSchema('1.1.0').extend(additions110);

/** The manifest schema for the latest modeled version. */
export const AgentPluginManifestSchema = AgentPluginManifest110Schema;

export const AGENT_PLUGIN_MANIFEST_SCHEMAS: Record<
  AgentPluginsVersion,
  z.ZodObject<z.ZodRawShape>
> = {
  '1.0.0': AgentPluginManifest100Schema,
  '1.1.0': AgentPluginManifest110Schema,
};

/** The schema for a modeled version, or the latest one for a newer version. */
export function agentPluginManifestSchemaFor(version: string): z.ZodObject<z.ZodRawShape> {
  return AGENT_PLUGIN_MANIFEST_SCHEMAS[version as AgentPluginsVersion] ?? AgentPluginManifestSchema;
}
