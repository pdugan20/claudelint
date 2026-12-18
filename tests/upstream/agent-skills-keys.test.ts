import { readFileSync } from 'fs';
import { join } from 'path';
import { SkillFrontmatterSchema } from '../../src/schemas/skill-frontmatter.schema';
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
});
