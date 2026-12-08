import { mkdir, writeFile } from 'fs/promises';
import { join } from 'path';
import { ApprovalsValidator } from '../../src/validators/approvals';
import { setupTestDir } from '../helpers/test-utils';

describe('ApprovalsValidator', () => {
  const { getTestDir } = setupTestDir();

  async function writeProjectFile(path: string, content: string): Promise<void> {
    await mkdir(join(getTestDir(), path, '..'), { recursive: true });
    await writeFile(join(getTestDir(), path), content);
  }

  async function validateProject(): Promise<Awaited<ReturnType<ApprovalsValidator['validate']>>> {
    const originalCwd = process.cwd();
    process.chdir(getTestDir());
    try {
      return await new ApprovalsValidator().validate();
    } finally {
      process.chdir(originalCwd);
    }
  }

  it('passes a valid policy file and classifier definition', async () => {
    await writeProjectFile(
      '.claude/approvals.yml',
      'version: 1\nrules:\n  - purpose: "Two people."\n    paths: ["**"]\n    verdict: { claude: comments, seats: 2 }\n'
    );
    await writeProjectFile(
      '.claude/classifiers/change_risk/def.yml',
      'version: 1\ndescription: "Risk"\nmodel: opus\nprompt: "Rate it."\n'
    );

    const result = await validateProject();

    expect(result.errors).toEqual([]);
  });

  it('reports errors in policy files and classifier definitions', async () => {
    await writeProjectFile(
      '.claude/approvals.yml',
      'version: 1\nrules:\n  - purpose: "Two people."\n    paths: ["**"]\n    verdict: { claude: comments }\n'
    );
    await writeProjectFile(
      '.claude/classifiers/change_risk/def.yml',
      'version: 1\ndescription: "Risk"\nprompt: "Rate it."\n'
    );

    const result = await validateProject();

    expect(result.errors.map((error) => [error.ruleId, error.file?.split('/').pop()])).toEqual([
      ['approvals-invalid-policy', 'approvals.yml'],
      ['approvals-invalid-classifier', 'def.yml'],
    ]);
  });

  it('skips a project without Claude Approvals files', async () => {
    const result = await validateProject();

    expect(result.valid).toBe(true);
    expect(result.errors).toEqual([]);
  });
});
