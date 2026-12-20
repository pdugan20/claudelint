#!/bin/bash
# Validate Claude plugin manifests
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

# Run claudelint validate-plugin
npm exec --no -- claudelint validate-plugin "$@"
