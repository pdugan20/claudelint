import type { Command } from 'commander';

// Import validators to ensure self-registration
import '../../validators';

// Import command registration functions
import { registerCheckAllCommand } from './check-all';
import { registerValidatorCommands } from './validator-commands';
import { registerConfigCommands } from './config-commands';
import { registerFormatCommand } from './format';
import { registerListRulesCommand } from './list-rules';
import { registerCheckDeprecatedCommand } from './check-deprecated';
import { registerMigrateCommand } from './migrate';
import { registerCacheClearCommand } from './cache-clear';
import { registerInstallPluginCommand } from './install-plugin';
import { registerWatchCommand } from './watch';
import { registerExplainCommand } from './explain';

/** Populate Commander without parsing argv or running a command. */
export function registerCommands(program: Command): void {
  registerCheckAllCommand(program);
  registerValidatorCommands(program);
  registerConfigCommands(program);
  registerFormatCommand(program);
  registerListRulesCommand(program);
  registerCheckDeprecatedCommand(program);
  registerMigrateCommand(program);
  registerCacheClearCommand(program);
  registerInstallPluginCommand(program);
  registerWatchCommand(program);
  registerExplainCommand(program);
}
