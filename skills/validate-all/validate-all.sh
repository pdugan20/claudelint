#!/bin/bash
# Run comprehensive claudelint validation
set -e

skill_dir="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")" && pwd -P)"
plugin_root="${skill_dir%/skills/*}"
launcher="$plugin_root/.claude-plugin/scripts/claudelint.js"
exec node "$launcher" check-all "$@"
