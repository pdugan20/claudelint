#!/bin/bash
# Format Claude Code files
set -e

skill_dir="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")" && pwd -P)"
plugin_root="${skill_dir%/skills/*}"
cli="$(node "$plugin_root/.claude-plugin/scripts/resolve-cli.js")"
if [ "$#" -eq 0 ]; then
    set -- --fix
fi
exec node "$cli" format "$@"
