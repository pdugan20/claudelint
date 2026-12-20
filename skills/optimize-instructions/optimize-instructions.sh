#!/bin/bash
# Interactive CLAUDE.md optimization skill
set -e

skill_dir="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")" && pwd -P)"
plugin_root="${skill_dir%/skills/*}"
launcher="$plugin_root/.claude-plugin/scripts/claudelint.js"
node "$launcher" --version > /dev/null

# This is an interactive skill - the script acknowledges invocation
# The actual work is done by Claude following SKILL.md instructions
echo "Starting interactive CLAUDE.md optimization..."
echo ""
echo "This skill will:"
echo "  1. Run validation to identify issues"
echo "  2. Explain problems conversationally"
echo "  3. Ask what you want to fix"
echo "  4. Make the changes"
echo "  5. Show results"
echo ""
echo "Let's analyze your CLAUDE.md file..."
