---
description: Generate SARIF output from claudelint to integrate with GitHub Code Scanning, VS Code, and other static analysis tools.
---

# SARIF Output

claudelint can output validation results in [SARIF](https://sarifweb.azurewebsites.net/) (Static Analysis Results Interchange Format) v2.1.0. This enables integration with GitHub Code Scanning, VS Code, and other SARIF-compatible tools.

## Generating SARIF Output

```bash
claudelint check-all --format sarif
```

To save to a file:

```bash
claudelint check-all --format sarif > results.sarif
```

For the CLI, use `check-all`. Node.js users can also [format API results](/api/formatters#sarif).

## GitHub code scanning

Keep the [required lint job](/integrations/ci#basic-setup). To publish findings separately, add these steps to an **advisory reporting job** after checkout, Node.js setup and `npm ci`. Give that job `contents: read` and `security-events: write` where uploads are supported. See [GitHub’s upload guide](https://docs.github.com/en/code-security/code-scanning/integrating-with-code-scanning/uploading-a-sarif-file-to-github) for repository requirements.

```yaml
- name: Generate SARIF even when lint finds issues
  run: npx claudelint check-all --format sarif > results.sarif
  continue-on-error: true
- name: Upload SARIF
  uses: github/codeql-action/upload-sarif@v4
  with:
    sarif_file: results.sarif
```

`continue-on-error` lets the upload run after a lint finding. An upload alone cannot enforce the lint threshold.

## VS Code SARIF Viewer

Install the [SARIF Viewer](https://marketplace.visualstudio.com/items?itemName=MS-SarifVSCode.sarif-viewer) extension, then open a `.sarif` file to navigate results inline in your editor.

```bash
# Generate SARIF file
claudelint check-all --format sarif > results.sarif

# Open in VS Code (with SARIF Viewer extension installed)
code results.sarif
```

## Output structure

Read `runs[0].tool.driver` for tool metadata and `runs[0].results` for findings. The report format version is `2.1.0`. For an exact CLI version on older builds that report `0.0.0`, run `npx claudelint --version`.

Here is one entry from `results` for the [missing import example](/guide/getting-started#resolve-a-finding). This is an excerpt, not a complete SARIF file.

```json
{
  "ruleId": "claude-md-import-missing",
  "level": "error",
  "message": {
    "text": "Imported file not found: missing.md"
  },
  "locations": [
    {
      "physicalLocation": {
        "artifactLocation": {
          "uri": "CLAUDE.md"
        },
        "region": {
          "startLine": 2
        }
      }
    }
  ]
}
```

## Severity Mapping

claudelint severities map to SARIF levels:

| claudelint | SARIF |
|-----------|-------|
| error | `error` |
| warning | `warning` |

## See Also

- [CLI Reference](/guide/cli-reference) - All output format options
- [CI/CD Integration](/integrations/ci) - General CI setup guide
