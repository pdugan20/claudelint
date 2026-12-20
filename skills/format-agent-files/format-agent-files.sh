#!/bin/bash
# Format Claude Code files
set -e

# Check dependencies
if ! command -v npm &> /dev/null; then
    echo "Error: npm not found"
    echo "Install Node.js from: https://nodejs.org"
    exit 1
fi

if ! npm exec --no -- claudelint --version &> /dev/null; then
    echo "Error: claude-code-lint not installed"
    echo "Install: npm install --save-dev claude-code-lint"
    exit 1
fi

# Default to --fix mode if no arguments
if [ $# -eq 0 ]; then
    npm exec --no -- claudelint format --fix
else
    npm exec --no -- claudelint format "$@"
fi
