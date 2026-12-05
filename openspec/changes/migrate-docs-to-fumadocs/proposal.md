## Why

Domitara’s public guides have fallen behind the web app, Android app, and API. Moving to Fumadocs adds searchable navigation and lets the API reference follow the registered routes.

## What Changes

- Replace Docusaurus with a statically exported Fumadocs site on the existing GitHub Pages URL.
- Refresh the public guides, screenshots where needed, and affected repository references.
- Generate the API reference from the Go router’s OpenAPI schema.

## Capabilities

### New Capabilities

- `public-documentation` covers the hosted guides, search, and API reference.

### Modified Capabilities

None.

## Impact

The docs workspace, Pages workflow, and repository docs references change. The Go API supplies the schema during the docs build.
