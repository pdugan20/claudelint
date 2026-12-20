#!/bin/bash
# Run comprehensive claudelint validation
set -e

skill_dir="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")" && pwd -P)"
plugin_root="${skill_dir%/skills/*}"
cli="$(node "$plugin_root/.claude-plugin/scripts/resolve-cli.js")"
exec node "$cli" check-all "$@"
