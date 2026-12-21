---
description: 'Schema reference for settings.json including permissions, attribution, and sandbox configuration.'
---

# Settings

<SchemaRef
  validator="Settings" validator-link="/validators/settings"
  docs="Settings" docs-link="https://code.claude.com/docs/en/settings-reference"
  schema="settings.json" schema-link="https://json.schemastore.org/claude-code-settings.json"
/>

<llm-only>

[Validator](/validators/settings) · [Settings](https://code.claude.com/docs/en/settings-reference) · [JSON Schema](https://json.schemastore.org/claude-code-settings.json)

</llm-only>

claudelint checks project and local settings. See [project hooks](/integrations/hooks) to run checks at session start.

The `settings.json` file configures Claude Code behavior. It can be located at `~/.claude/settings.json` (global), `.claude/settings.json` (project), or `.claude/settings.local.json` (local, gitignored).

## Fields

### Permissions

| Field                          | Type     | Required | Description                                                   |
| ------------------------------ | -------- | -------- | ------------------------------------------------------------- |
| `allow`                        | string[] | no       | Permission patterns to auto-allow (e.g., `"Bash(npm run *)"`) |
| `deny`                         | string[] | no       | Permission patterns to always deny                            |
| `ask`                          | string[] | no       | Permission patterns to always prompt                          |
| `defaultMode`                  | string   | no       | `acceptEdits`, `bypassPermissions`, `default`, or `plan`      |
| `disableBypassPermissionsMode` | string   | no       | Set to `"disable"` to prevent bypass                          |
| `additionalDirectories`        | string[] | no       | Extra directories to allow access to                          |
| `blockReadsOutsideWorkingDirectories` | boolean | no | Block file reads outside the working directories |
| `blockWritesOutsideWorkingDirectories` | boolean | no | Make Write, Edit, and NotebookEdit refuse paths outside the working directories in every permission mode |
| `denyInsteadOfPrompting` | boolean | no | Deny tool calls that would otherwise wait on a permission prompt (user or managed settings) |

### Attribution

| Field    | Type   | Required | Description             |
| -------- | ------ | -------- | ----------------------- |
| `commit` | string | no       | Commit message template |
| `pr`     | string | no       | PR description template |
| `sessionUrl` | boolean | no | Include the cloud or Remote Control session URL in attribution |

### Sandbox

| Field                       | Type     | Required | Description                                                  |
| --------------------------- | -------- | -------- | ------------------------------------------------------------ |
| `enabled`                   | boolean  | no       | Enable sandboxing                                            |
| `failIfUnavailable`         | boolean  | no       | Fail rather than run unsandboxed when the sandbox is missing |
| `autoAllowBashIfSandboxed`  | boolean  | no       | Auto-allow bash in sandbox                                   |
| `excludedCommands`          | string[] | no       | Commands excluded from sandbox                               |
| `allowUnsandboxedCommands`  | boolean  | no       | Allow the `dangerouslyDisableSandbox` escape hatch           |
| `enableWeakerNestedSandbox` | boolean  | no       | Allow weaker nested sandbox                                  |
| `filesystem`                | object   | no       | Filesystem read/write allow and deny lists                   |
| `credentials` | object | no | File and environment variable protection. User or managed settings can set `preset` to `standard` or `none` |
| `allowNewRepositories` | boolean | no | Permit new Git repositories in a sandbox on macOS (user or managed settings) |
| `network`                   | object   | no       | Network restrictions (see below)                             |
| `allowAppleEvents` | boolean | no | Permit Apple Events on macOS |
| `allowNestedUserNamespaces` | boolean | no | Let sandboxed commands on Linux and WSL2 create user namespaces (user or managed settings) |
| `bwrapPath` | string | no | Managed bubblewrap executable path |
| `socatPath` | string | no | Managed socat executable path |
| `enableWeakerNetworkIsolation` | boolean | no | Permit macOS TLS trust service access |
| `ignoreViolations` | object | no | Map command substrings to arrays of violation substrings to suppress |
| `ripgrep` | object | no | Custom command and optional args for ripgrep |

### Sandbox network

| Field                     | Type     | Required | Description                             |
| ------------------------- | -------- | -------- | --------------------------------------- |
| `allowedDomains`          | string[] | no       | Domains the sandbox may reach           |
| `deniedDomains`           | string[] | no       | Domains the sandbox may not reach       |
| `allowManagedDomainsOnly` | boolean  | no       | Restrict to managed domains             |
| `allowUnixSockets`        | string[] | no       | Unix sockets the sandbox may connect to |
| `allowAllUnixSockets`     | boolean  | no       | Allow all Unix sockets                  |
| `allowLocalBinding`       | boolean  | no       | Allow binding to local ports            |
| `allowMachLookup`         | string[] | no       | Mach services the sandbox may look up   |
| `httpProxyPort`           | number   | no       | HTTP proxy port                         |
| `socksProxyPort`          | number   | no       | SOCKS proxy port                        |
| `strictAllowlist` | boolean | no | Deny hosts outside the sandbox allowlist |

## Example

```json
{
  "permissions": {
    "allow": ["Bash(npm run *)", "Bash(git *)", "Read", "Edit"],
    "deny": ["Bash(rm -rf *)"]
  },
  "sandbox": {
    "enabled": true,
    "network": {
      "allowedDomains": ["registry.npmjs.org"]
    }
  }
}
```

The schema validates setting values across scopes. It does not enforce whether a setting is permitted in a particular file or change runtime policy. Scope restrictions are listed in the [upstream settings reference](https://code.claude.com/docs/en/settings-reference#scopes).

## Managed gateway sign-in

For [`inferenceIdpOidc`](https://code.claude.com/docs/en/settings-reference#inferenceidpoidc), supply `clientId` and either `issuer` or both `authorizationUrl` and `tokenUrl`. If you choose `access_token` for `bearerTokenType`, include a space-separated `scopes` string. The default token type is `id_token`. Optional fields include `appendOfflineAccess`, `resource`, `redirectHost` (`localhost` or `127.0.0.1`), and `redirectPort`.

## Full field reference

The schema checks the shape of each setting. Claude Code only applies some settings in specific [scopes](https://code.claude.com/docs/en/settings-reference#scopes). A managed setting can pass validation in a project file even though Claude Code ignores it there.

| Field                             | Type    | Required | Description                                                                                          |
| --------------------------------- | ------- | -------- | ---------------------------------------------------------------------------------------------------- |
| `allowMobileSimulatorToolsOutsideSandbox` | boolean | no | Managed exception for Claude Desktop simulator tools |
| `allowNestedModelAccessUnderForceLogin` | boolean | no | Managed setting for nested calls on a self-hosted runner |
| `customHeadersHelper` | string | no | Command that supplies gateway request headers (user or managed settings) |
| `desktopMcpServersListScope` | string | no | Managed desktop MCP list scope of `code`, `all`, or `off` |
| `inferenceIdpOidc` | object | no | [Gateway sign-in](#managed-gateway-sign-in) from device-managed settings |
| `precomputeCompactionEnabled` | boolean | no | Allow background summaries before compaction |
| `availableModelsMatch` | string | no | Managed model allowlist matching: `prefix` or `exact` |
| `deniedModels` | string[] | no | Managed model aliases or IDs to block |
| `bashEditDiffEnabled` | boolean | no | Record file changes during Bash commands; project settings cannot enable recording |
| `maxProseWidth` | number | no | Whole terminal columns, minimum 40 |
| `syncClaudeAiPlugins` | boolean | no | Set false to stop syncing and loading account plugins; project settings cannot disable sync |
| `prependPlugins` | string[] | no | Plugin IDs whose mods run first, from user or managed settings |
| `appendPlugins` | string[] | no | Plugin IDs whose mods run last, from user or managed settings |
| `allowClaudeInChromeWithManagedMcp` | boolean | no | Device-managed exception allowing Chrome with managed MCP configuration |
| `allowedProviders` | string[] | no | Managed provider allowlist: `anthropic`, `bedrock`, `vertex`, `foundry`, `anthropicAws`, `mantle`, `customEndpoint`, `gateway` |
| `gatewayInternalNetworks` | string[] | no | At most four nonoverlapping public IPv4 CIDRs, /8–/32, from device-managed settings |
| `$schema`                         | string  | No       | —                                                                                                    |
| `advisorModel`                    | string  | No       | Model the advisor tool uses to answer Claude's questions                                             |
| `agent`                           | string  | No       | Named subagent to use for the main session                                                           |
| `agentPushNotifEnabled`           | boolean | No       | Let Claude send push notifications through Remote Control                                            |
| `allowAllClaudeAiMcps`            | boolean | No       | Load claude.ai connectors alongside `managed-mcp.json` (managed only)                                |
| `allowManagedHooksOnly`           | boolean | No       | Run only managed hooks, SDK hooks and hooks from plugins the organization requires                   |
| `allowManagedMcpServersOnly`      | boolean | No       | Treated as `true`                                                                                    |
| `allowManagedPermissionRulesOnly` | boolean | No       | Accept `allow`, `ask` and `deny` rules only from managed settings                                    |
| `allowedChannelPlugins`           | array   | No       | Replace the default list of channel plugins allowed to send messages (managed only)                  |
| `allowedHttpHookUrls`             | array   | No       | URL patterns HTTP hooks can call. Use `*` as a wildcard                                              |
| `allowedMcpServers`               | array   | No       | MCP servers users can add                                                                            |
| `alwaysThinkingEnabled`           | boolean | No       | Enable extended thinking by default for all sessions. Typically configured via the `/config` command |
| `apiKeyHelper`                    | string  | No       | Shell command that returns an API credential                                                         |
| `askUserQuestionTimeout`          | string  | No       | Idle time before an unanswered `AskUserQuestion` dialog continues (default `"never"`)                |
| `attribution`                     | object  | No       | Customize attribution for git commits and pull requests. See Attribution settings                    |
| `autoCompactEnabled`              | boolean | No       | Compact conversations near the context limit (default `true`)                                        |
| `autoMemoryDirectory`             | string  | No       | Directory for auto memory, specified as an absolute path or a path starting with `~/`                |
| `autoMemoryEnabled`               | boolean | No       | Let Claude read and write auto memory (default `true`)                                               |
| `autoMode`                        | object  | No       | Rules for what the auto mode classifier allows or blocks                                             |
| `autoScrollEnabled`               | boolean | No       | Follow new output in fullscreen mode (default `true`)                                                |
| `autoUpdatesChannel`              | string  | No       | Update channel, either `"latest"` (default) or `"stable"`                                            |
| `availableModels`                 | array   | No       | Models users can select                                                                              |
| `awaySummaryEnabled`              | boolean | No       | Show a one-line session recap when you return to the terminal after a few minutes away               |
| `awsAuthRefresh`                  | string  | No       | Custom script that modifies the `.aws` directory (see advanced credential configuration)             |
| `awsCredentialExport`             | string  | No       | Custom script that outputs JSON with AWS credentials (see advanced credential configuration)         |
| `axScreenReader`                  | boolean | No       | Use plain text without decorative borders or animations for screen readers                           |
| `blockedMarketplaces`             | array   | No       | Marketplace sources the organization blocks (managed only)                                           |
| `browserExternalPageTools`        | string  | No       | Set to `"disabled"` to prevent tools from reading or acting on external pages (managed only)         |
| `channelsEnabled`                 | boolean | No       | Allow channels for the organization (managed only)                                                   |
| `claudeMd`                        | string  | No       | Organization-wide `CLAUDE.md` instructions from managed settings                                     |
| `claudeMdExcludes`                | array   | No       | Glob patterns or absolute paths of `CLAUDE.md` files to skip when loading memory                     |
| `cleanupPeriodDays`               | number  | No       | Days to keep session files before deleting them (default `30`, minimum `1`)                          |
| `companyAnnouncements`            | array   | No       | Announcements to rotate through at startup                                                           |
| `defaultShell`                    | string  | No       | Shell for `!` commands, either `"bash"` or `"powershell"`                                            |
| `deniedMcpServers`                | array   | No       | MCP servers to block by URL, command or name                                                         |
| `disableAgentView`                | boolean | No       | Turn off background agents and agent view                                                            |
| `disableAllHooks`                 | boolean | No       | Disable all hooks and any custom status line                                                         |
| `disableArtifact`                 | boolean | No       | Disable the Artifact tool. This setting is deprecated in favor of `enableArtifact`                   |
| `disableAutoMode`                 | string  | No       | Set to `"disable"` to prevent auto mode from starting                                                |
| `disableBundledSkills`            | boolean | No       | Turn off the skills and workflows bundled with Claude Code                                           |
| `disableClaudeAiConnectors`       | boolean | No       | Prevent Claude Code from fetching or connecting to claude.ai MCP connectors                          |
| `disableDeepLinkRegistration`     | string  | No       | Set to `"disable"` to prevent registration of the `claude-cli://` protocol handler                   |
| `disableRemoteControl`            | boolean | No       | Block Remote Control, including automatic connections at startup                                     |
| `disableSideloadFlags`            | boolean | No       | Reject `--plugin-dir`, `--plugin-url`, `--agents` and `--mcp-config` at startup (managed only)       |
| `disableSkillShellExecution`      | boolean | No       | Prevent skills and custom commands from running inline shell commands                                |
| `disableWorkflows`                | boolean | No       | Disable dynamic workflows and bundled workflow commands (default `false`)                            |
| `disabledMcpjsonServers`          | array   | No       | List of specific MCP servers from `.mcp.json` files to reject                                        |
| `editorMode`                      | string  | No       | Input key bindings, either `"normal"` (default) or `"vim"`                                           |
| `effortLevel`                     | string  | No       | Default effort level for models without a saved preference                                           |
| `enableAllProjectMcpServers`      | boolean | No       | Automatically approve all MCP servers in project `.mcp.json` files                                   |
| `enableArtifact`                  | boolean | No       | Set to `false` to turn off the Artifact tool                                                         |
| `enabledMcpjsonServers`           | array   | No       | Specific MCP servers to approve from project `.mcp.json` files                                       |
| `enabledPlugins`                  | object  | No       | —                                                                                                    |
| `enforceAvailableModels`          | boolean | No       | Treated as `true`. Applies in v2.1.175 and later                                                     |
| `env`                             | object  | No       | Environment variables for each session and its subprocesses                                          |
| `extraKnownMarketplaces`          | object  | No       | —                                                                                                    |
| `fallbackModel`                   | array   | No       | Backup models to try in order when the primary model is overloaded or unavailable                    |
| `fastModePerSessionOptIn`         | boolean | No       | Require users to turn on fast mode separately for each session                                       |
| `feedbackSurveyRate`              | number  | No       | Probability of showing the session quality survey, from `0` (never) to `1` (whenever eligible)       |
| `fileCheckpointingEnabled`        | boolean | No       | Save a copy of each file before editing so `/rewind` can restore it (default `true`)                 |
| `fileSuggestion`                  | object  | No       | Configure a custom script for `@` file autocomplete. See File suggestion settings                    |
| `footerLinksRegexes`              | array   | No       | Patterns that turn matching text in Claude's output into links in the footer                         |
| `forceLoginGatewayUrl`            | string  | No       | Set and lock the gateway URL on the `/login` screen                                                  |
| `forceLoginMethod`                | string  | No       | Restrict sign-in to `"claudeai"`, `"console"` or `"gateway"`                                         |
| `forceLoginOrgUUID`               | string \| string[] | No       | No organization is permitted to log in until the value is fixed                                      |
| `forceRemoteSettingsRefresh`      | boolean | No       | Wait for fresh remote settings before starting the CLI (managed only)                                |
| `gcpAuthRefresh`                  | string  | No       | Command to refresh Google Cloud Application Default Credentials                                      |
| `hooks`                           | object  | No       | Configure custom commands to run at lifecycle events. See hooks documentation for format             |
| `httpHookAllowedEnvVars`          | array   | No       | Environment variables HTTP hooks can use in request headers                                          |
| `includeGitInstructions`          | boolean | No       | Include built-in commit and pull request instructions and a Git status snapshot (default `true`)     |
| `inputNeededNotifEnabled`         | boolean | No       | Send a push notification through Remote Control when Claude needs your input                         |
| `language`                        | string  | No       | Preferred language for Claude's responses                                                            |
| `minimumVersion`                  | string  | No       | Oldest version that automatic updates and `claude update` can install                                |
| `model`                           | string  | No       | Default model unless overridden by `--model` or `ANTHROPIC_MODEL`                                    |
| `modelOverrides`                  | object  | No       | Map Anthropic model IDs to provider-specific model IDs such as Amazon Bedrock inference profile ARNs |
| `otelHeadersHelper`               | string  | No       | Command that generates OpenTelemetry headers at startup and at regular intervals                     |
| `outputStyle`                     | string  | No       | Configure an output style to adjust the system prompt. See output styles documentation               |
| `parentSettingsBehavior`          | string  | No       | How managed settings combine with policies from an SDK or IDE host (default `"first-wins"`)          |
| `permissions`                     | object  | No       | See table below for structure of permissions                                                         |
| `plansDirectory`                  | string  | No       | Directory for plan files (default `~/.claude/plans`). Relative paths start at the project root       |
| `pluginSuggestionMarketplaces`    | array   | No       | (Managed settings only) Marketplace names whose plugins can appear as contextual install suggestions |
| `pluginTrustMessage`              | string  | No       | Text to append to the plugin trust warning before installation (managed only)                        |
| `policyHelper`                    | object  | No       | Administrator-provided program that computes managed settings at startup                             |
| `prUrlTemplate`                   | string  | No       | URL template for pull request links in the footer and tool results                                   |
| `preferredNotifChannel`           | string  | No       | How to notify you when a task finishes or Claude needs permission (default `"auto"`)                 |
| `prefersReducedMotion`            | boolean | No       | Reduce or disable UI animations (spinners, shimmer, flash effects) for accessibility                 |
| `remoteControlAtStartup`          | boolean | No       | Connect Remote Control automatically when an interactive session starts                              |
| `requiredMaximumVersion`          | string  | No       | Newest Claude Code version allowed to start (managed only)                                           |
| `requiredMinimumVersion`          | string  | No       | Oldest Claude Code version allowed to start (managed only)                                           |
| `respectGitignore`                | boolean | No       | Apply `.gitignore` patterns in the `@` file picker (default `true`)                                  |
| `respondToBashCommands`           | boolean | No       | Let Claude respond after you run a shell command with `!` (default `true`)                           |
| `sandbox`                         | object  | No       | —                                                                                                    |
| `showClearContextOnPlanAccept`    | boolean | No       | Show the option to clear context when accepting a plan (default `false`)                             |
| `showThinkingSummaries`           | boolean | No       | Show extended thinking summaries in interactive sessions (default `false`)                           |
| `showTurnDuration`                | boolean | No       | Show how long each response took (default `true`)                                                    |
| `skillListingBudgetFraction`      | number  | No       | Fraction of the context window reserved for the skill list (default `0.01`)                          |
| `skillListingMaxDescChars`        | number  | No       | Character limit for each skill's combined `description` and `when_to_use` text (default `1536`)      |
| `skillOverrides`                  | object  | No       | Choose which skills Claude can see and which users can invoke with a slash command                   |
| `skipWebFetchPreflight`           | boolean | No       | Skip the WebFetch domain check that sends the requested hostname to `api.anthropic.com`              |
| `spinnerTipsEnabled`              | boolean | No       | Show tips while Claude works (default `true`)                                                        |
| `spinnerTipsOverride`             | object  | No       | Add custom spinner tips or replace the built-in tips                                                 |
| `spinnerVerbs`                    | object  | No       | Add or replace the action verbs shown while Claude works                                             |
| `sshConfigs`                      | array   | No       | SSH connections to list in the Desktop environment menu                                              |
| `statusLine`                      | object  | No       | Command that displays a custom status line below the prompt                                          |
| `strictKnownMarketplaces`         | array   | No       | Marketplace sources users can add and install plugins from (managed only)                            |
| `strictPluginOnlyCustomization`   | array   | No       | Block user and project skills, agents, hooks and MCP servers (managed only)                          |
| `syntaxHighlightingDisabled`      | boolean | No       | Disable syntax highlighting in diffs, code blocks, and file previews                                 |
| `teammateMode`                    | string  | No       | How to display agent teammates (default `"in-process"`)                                              |
| `terminalProgressBarEnabled`      | boolean | No       | Show a progress bar in supported terminals (default `true`)                                          |
| `theme`                           | string  | No       | Interface color theme, such as `"auto"`, `"light"` or `"dark"`                                       |
| `tui`                             | string  | No       | Terminal renderer, either `"fullscreen"` or `"default"`                                              |
| `ultracode`                       | boolean | No       | Let Claude plan a workflow for each substantial task automatically                                   |
| `useAutoModeDuringPlan`           | boolean | No       | Let the auto mode classifier review shell commands in plan mode when available (default `true`)      |
| `verbose`                         | boolean | No       | Show full tool output (default `false`). The `viewMode` setting takes precedence                     |
| `viewMode`                        | string  | No       | Transcript view at startup (`"default"`, `"verbose"` or `"focus"`)                                   |
| `voice`                           | object  | No       | Enable voice dictation and select `"hold"` or `"tap"` mode                                           |
| `voiceEnabled`                    | boolean | No       | Legacy alias for `voice.enabled`. Prefer the `voice` object                                          |
| `wheelScrollAccelerationEnabled`  | boolean | No       | Speed up mouse wheel scrolling during fast scrolls in fullscreen mode (default `true`)               |
| `workflowKeywordTriggerEnabled`   | boolean | No       | Let the word `ultracode` in a prompt start a dynamic workflow (default `true`)                       |
| `wslInheritsWindowsSettings`      | boolean | No       | Read Windows managed settings in WSL (Windows managed settings only)                                 |
| `autoCompactWindow` | number | no | Context window used for auto-compaction, 100000 to 1000000 tokens |
| `autoContinueAtUsageLimit` | boolean | no | Continue automatically when a usage limit resets |
| `bashOutputMaxChars` | number | no | Positive integer limit for Bash output; runtime clamps to its supported range |
| `crossSessionInbound` | string | no | Inbound session messages: accept, hold, or refuse |
| `desktopSessionCleanupPeriodDays` | number | no | Nonnegative number of days before desktop session cleanup |
| `dialogExpiry` | string | no | Dialog timeout: 60s, 5m, 10m, or never |
| `disableBrowserExternalNavigation` | boolean | no | Disable browser navigation outside permitted surfaces |
| `disableCommandPluginSources` | boolean | no | Block command-based plugin sources |
| `disableDesktopLocalSessions` | boolean | no | Disable desktop local sessions |
| `disableMobileSimulatorTools` | boolean | no | Disable mobile simulator tools |
| `emojiCompletionEnabled` | boolean | no | Enable emoji completion |
| `enableWorkflows` | boolean | no | Enable workflow support |
| `fastMode` | boolean | no | Enable fast mode |
| `feedbackDrafts` | string | no | Legacy option. Claude Code removed feedback drafts in December 2026 |
| `includeCoAuthoredBy` | boolean | no | Deprecated commit attribution toggle |
| `isolatePeerMachines` | boolean | no | Isolate peer machines |
| `keybindingFlavor` | string | no | Keyboard bindings: classic or readline |
| `managedMcpServers` | object | no | Managed remote HTTP or SSE MCP servers keyed by name |
| `managedSourcesBehavior` | string | no | Managed settings composition: first-wins or merge |
| `maxEffortLevel` | string | no | Maximum effort: low, medium, high, xhigh, or max |
| `modelPicker` | object | no | Model picker options and optional replacement of built-in choices |
| `modelPricing` | object | no | Multiplier above 0 and up to 10. Each override needs `input`, `output`, `cacheRead`, and either `cacheWrite` or both `cacheWrite5m` and `cacheWrite1h`. [Long-prompt rates](https://code.claude.com/docs/en/settings-reference#fields-for-modelpricing) go in `longPrompt` |
| `modelSettings` | object | no | Per-model effortLevel and maxEffortLevel |
| `pluginConfigs` | object | no | Non-sensitive plugin options and per-server configuration values |
| `processWrapper` | string | no | Command prefix used to wrap child processes |
| `promptCacheTtl` | string | no | Prompt cache TTL: 5m or 1h |
| `promptSuggestionEnabled` | boolean | no | Enable prompt suggestions |
| `remote` | object | no | Default cloud environment in defaultEnvironmentId |
| `skipAutoPermissionPrompt` | boolean | no | Legacy option. Ignored since Claude Code v2.1.353 |
| `skipDangerousModePermissionPrompt` | boolean | no | Dismiss the bypass-permissions introduction prompt |
| `spellcheck` | object | no | Spellcheck enabled state, checker, language, and color |
| `sshHostAllowlist` | string[] | no | Allowed SSH hosts |
| `sshHostCommands` | object[] | no | Each [connection](https://code.claude.com/docs/en/settings-reference#sshhostcommands) needs a unique `id`, a one-line `name`, and a `command`. Run `claudelint validate-settings` to check IDs across this list and `sshConfigs`. Optional fields include `sshIdentityFile` and `startDirectory` (absolute or home-relative) |
| `subagentPromptCacheTtl` | string | no | Subagent prompt cache TTL: 5m or 1h |
| `switchModelsOnFlag` | boolean | no | Allow model switching on feature flag changes |
| `syncClaudeAiSkills` | boolean | no | Sync skills from claude.ai |
| `taskOutputMaxChars` | number | no | Positive integer task output limit; runtime clamps to its supported range |
| `terminalTitleFromRename` | boolean | no | Use session rename for the terminal title |
| `timeFormat` | string | no | Clock display format or pattern |
| `timeZone` | string | no | IANA time zone for clock display |
| `vimInsertModeRemaps` | object | no | Map two-character sequences to `<Esc>` |
| `workflowSizeGuideline` | string | no | Workflow size: unrestricted, small, medium, or large |
| `worktree` | object | no | baseRef (fresh or head), symlinkDirectories, sparsePaths, bgIsolation (worktree or none), and location (Desktop SSH worktree folder) |
| `allowedAdminConsoleOrgUUIDs` | string \| string[] | no | (Managed settings only) Enterprise Admin Console organizations whose settings a managed machine accepts |
| `attributionProject` | string | no | claude.ai Project UUID or ID that usage reports group this usage under |
| `attributionProjectPolicy` | object | no | (Managed settings only) Organization default Project for usage reports, in `default` |
| `disableDirectMcpSkills` | boolean | no | (Managed settings only) Turn skills from MCP servers off (`true`) or on (`false`) for the organization |
| `disableRemotePreviewScripts` | boolean | no | (Managed settings only) Stop scripts in desktop HTML previews for SSH and WSL sessions |
| `disableWindowsBashCommandSplit` | boolean | no | (Managed settings only) Pass long Bash commands on Windows as a single argument |
| `enforceAnthropicSignIn` | boolean | no | (Managed settings only) Require a claude.ai or Enterprise Admin Console sign-in |
| `idleCompaction` | boolean | no | **Default**: `true`. Compact long conversations while the session is idle |
