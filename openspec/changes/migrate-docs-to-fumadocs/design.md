## Context

GitHub Pages serves Domitara’s public documentation beneath `/domitara`. The README and web app link directly to individual guides.

## Goals

Retain public URLs, update the guides against the current application, and make the guides and generated reference searchable.

## Decisions

- Keep the pnpm docs workspace and the GitHub Actions deployment. Export Next.js at build time and use Fumadocs MDX for guide content and navigation.
- Build a search index into the export and query it in the browser.
- Use the server’s route registration to export Huma’s OpenAPI document during the docs build. Describe the raw multipart routes in the API overview.

## Risks / Trade-offs

The Pages prefix affects images, search requests, and navigation. Check the exported files and serve the output under that prefix before deployment.

## Migration Plan

Deploy the verified export on merge to main. Reverting the migration restores the previous Pages build.
