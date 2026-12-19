# Releasing claudelint

Use the [release runbook](docs/releasing.md) for the release checklist, version synchronization, publishing, verification and recovery.

The local release command creates and pushes the release commit and tag. The [tag workflow](.github/workflows/publish.yml) publishes to npm and creates the GitHub release with its plugin archive.
