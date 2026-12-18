import { readFileSync } from 'fs';
import { join } from 'path';
import {
  AGENT_SKILLS_FIELDS,
  SkillFrontmatterSchema,
} from '../../src/schemas/skill-frontmatter.schema';
import { CodexSkillMetadataSchema } from '../../src/schemas/codex-skill-metadata.schema';
import { extractYamlKeys } from '../../scripts/upstream/extract';
import { schemaPaths, tableKeys } from '../../scripts/upstream/schema-keys';

/**
 * The Agent Skills specification defines the frontmatter every Agent Skills client reads.
 * claudelint's skill schema must accept all of it. The check runs in one direction only:
 * the schema also models Claude Code's own fields, which the specification doesn't list.
 */
describe('Agent Skills specification frontmatter', () => {
  const spec = readFileSync(
    join(__dirname, '../../docs-baseline/agent-skills-specification.md'),
    'utf8'
  );
  const documented = tableKeys(spec, [{ heading: 'Frontmatter', min: 6 }]);

  it('is fully modeled by SkillFrontmatterSchema', () => {
    const modeled = schemaPaths(SkillFrontmatterSchema);
    expect(documented.filter((field) => !modeled.has(field))).toEqual([]);
  });

  it('matches the shared field list that every target accepts', () => {
    expect([...AGENT_SKILLS_FIELDS].sort()).toEqual([...documented].sort());
  });
});

describe("Codex's agents/openai.yaml keys", () => {
  const page = readFileSync(join(__dirname, '../../docs-baseline/codex-skills.md'), 'utf8');
  const documented = extractYamlKeys(page)
    .map((fact) => fact.replace('yaml-key:', ''))
    .sort();

  it('are modeled exactly by CodexSkillMetadataSchema', () => {
    expect(documented.length).toBeGreaterThanOrEqual(12);
    expect([...schemaPaths(CodexSkillMetadataSchema)].sort()).toEqual(documented);
  });
});
