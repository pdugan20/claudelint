import { filterIgnored } from '../utils/config/ignore';
import { existsSync } from 'fs';
import { basename, dirname, join } from 'path';
import { isWithin } from '../utils/filesystem/paths';
import { FileValidator, ValidationResult, BaseValidatorOptions } from './file-validator';
import { ValidatorRegistry } from '../utils/validators/factory';

// Auto-register all rules
import '../rules';

/**
 * Options specific to Commands validator
 */
export type CommandsValidatorOptions = BaseValidatorOptions;

/**
 * Validates deprecated Commands usage and suggests migration to Skills
 *
 * Commands were deprecated in favor of Skills. This validator:
 * - Detects .claude/commands directory usage
 * - Warns about commands in plugin.json
 * - Suggests migration path to skills
 */
export class CommandsValidator extends FileValidator {
  async validate(): Promise<ValidationResult> {
    const root = this.selectedFile ? commandProject(this.selectedFile) : this.basePath;
    const selected = this.selectedDirectory;
    if (!root || this.missingPath) {
      this.markSkipped('no .claude/commands/');
      return this.getResult();
    }
    const commandsDir = join(root, '.claude', 'commands');
    if (selected && !isWithin(selected, commandsDir) && !isWithin(commandsDir, selected)) {
      this.markSkipped('outside .claude/commands/');
      return this.getResult();
    }
    this.trackDependency(join(root, '.gitignore'));
    this.trackDependency(join(root, '.claudelintignore'));
    if (!this.scopeDirsToChangedFiles([commandsDir]).length) {
      this.markSkipped('no changed commands');
      return this.getResult();
    }
    if (!filterIgnored([commandsDir], root, this.options, true).length) {
      this.markSkipped('ignored .claude/commands/');
      return this.getResult();
    }
    if (existsSync(commandsDir)) {
      this.markScanned([commandsDir]);
    } else {
      this.markSkipped('no .claude/commands/');
    }

    // Execute ALL Commands rules via category-based discovery
    // The rule needs the project root even when --path names a single command.
    await this.executeRulesForCategory('Commands', root, '');

    return this.getResult();
  }
}

function commandProject(file: string): string | undefined {
  for (let dir = dirname(file); dir !== dirname(dir); dir = dirname(dir)) {
    if (basename(dir) === 'commands' && basename(dirname(dir)) === '.claude') {
      return dirname(dirname(dir));
    }
  }
  return undefined;
}

// Register validator with factory
ValidatorRegistry.register(
  {
    id: 'commands',
    name: 'Commands Validator',
    description: 'Detects deprecated Commands usage and suggests migration to Skills',
    filePatterns: ['**/.claude/commands/**/*'],
    enabled: true,
  },
  (options) => new CommandsValidator(options)
);
