## ADDED Requirements

### Requirement: Static public guides
The docs site SHALL serve the existing guide paths and assets beneath the GitHub Pages project prefix.

#### Scenario: Opening a saved guide link
- **WHEN** a reader directly opens an existing guide URL
- **THEN** the guide, navigation, and screenshots load from the static site

### Requirement: Browser search
The docs site SHALL provide search over the guides and API reference using a build-generated index.

#### Scenario: Searching the Pages deployment
- **WHEN** a reader searches for a documented feature or endpoint
- **THEN** matching results link to their pages beneath the project prefix

### Requirement: Generated API reference
The docs build SHALL generate the published API reference from the registered Huma schema.

#### Scenario: Building documentation from source
- **WHEN** the docs are built from a checkout
- **THEN** the reference reflects the operations exposed by that checkout’s OpenAPI schema
