/**
 * Rule: skill-npm-script-not-found
 *
 * Errors when a skill tells the agent to run an npm script that package.json doesn't have.
 */

import { Rule } from '../../types/rule';
import { dirname } from 'path';
import { extractNpmRunReferences, findPackageScripts } from '../../utils/npm-scripts';
import { isProjectSkillFile, skillDocuments } from '../../utils/filesystem/skill-documents';

export const rule: Rule = {
  meta: {
    id: 'skill-npm-script-not-found',
    name: 'Skill npm Script Not Found',
    description: 'Skill names an npm or pnpm script missing from the nearest package.json',
    category: 'Skills',
    severity: 'error',
    fixable: false,
    deprecated: false,
    since: '1.1.0',
    docUrl: 'https://claudelint.com/rules/skills/skill-npm-script-not-found',
    docs: {
      recommended: true,
      summary: 'Errors when a skill names an npm script that does not exist in package.json.',
      rationale: 'An agent that follows the skill runs a command that fails.',
      details:
        'claudelint checks npm run and pnpm run commands in SKILL.md and the Markdown files ' +
        'beside it against the nearest package.json. Changelogs and evaluation folders are ' +
        'skipped.\n\n' +
        'Commands that select another directory or workspace, use --if-present or compute the ' +
        'script name are skipped too. Only skills in .agents/skills and .claude/skills are checked, ' +
        "because a distributed skill names other projects' scripts.",
      examples: {
        incorrect: [
          {
            description: 'The script does not exist in package.json',
            code: '---\nname: release-check\ndescription: Checks a release before publication\n---\n\n```bash\nnpm run relase:check\n```',
            language: 'markdown',
          },
        ],
        correct: [
          {
            description: 'The script exists in package.json',
            code: '---\nname: release-check\ndescription: Checks a release before publication\n---\n\n```bash\nnpm run release:check\n```',
            language: 'markdown',
          },
        ],
      },
      howToFix:
        'Match the command to a script in the nearest package.json. Remove the step if the script is gone.',
      whenNotToUse:
        'Disable this rule for a project skill that also runs in other repositories and names their scripts.',
      relatedRules: ['claude-md-npm-script-not-found', 'skill-command-path-not-found'],
    },
  },

  validate: (context) => {
    if (!isProjectSkillFile(context.filePath)) return;

    const scripts = findPackageScripts(dirname(context.filePath), context.dependsOn);
    if (!scripts) return;

    for (const { name, content } of skillDocuments(context)) {
      for (const { script, line } of extractNpmRunReferences(content)) {
        if (script in scripts) continue;
        const isSkillFile = name === 'SKILL.md';
        context.report({
          message: isSkillFile
            ? `npm script "${script}" does not exist in package.json`
            : `npm script "${script}" does not exist (${name}:${line})`,
          line: isSkillFile ? line : undefined,
        });
      }
    }
  },
};
