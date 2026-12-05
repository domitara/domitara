# Domitara

**Self-hosted home inventory & management** — a modern replacement for [Homebox](https://github.com/hay-kot/homebox).

[![CI](https://img.shields.io/github/actions/workflow/status/domitara/domitara/pr-checks.yml?branch=main&label=CI)](https://github.com/domitara/domitara/actions/workflows/pr-checks.yml)
[![Docs](https://img.shields.io/github/actions/workflow/status/domitara/domitara/docs.yml?branch=main&label=docs)](https://domitara.github.io/domitara/)
[![Release](https://img.shields.io/github/v/release/domitara/domitara?label=release&sort=semver)](https://github.com/domitara/domitara/releases)
[![Docker Image](https://img.shields.io/badge/ghcr.io-domitara%2Fdomitara-blue?logo=docker&logoColor=white)](https://github.com/domitara/domitara/pkgs/container/domitara)
[![License: MIT](https://img.shields.io/badge/license-MIT-green)](./LICENSE)

Catalog everything you own — photos, documents, purchase info, serial numbers, warranties, and custom fields — organized by home, room/location, and label. Track maintenance schedules, map electrical panels, and manage multiple properties with per-user roles, all from a self-hosted web app or the native Android companion.

📖 **Full documentation:** https://domitara.github.io/domitara/

![Domitara dashboard](apps/docs/public/img/web/dashboard.png)

## Features

- **Inventory tracking** — Catalog items with photos, documents, purchase info, serial numbers, and free-form custom fields
- **Locations & Labels** — Organize items by a room/container tree, and tag them with color-coded labels
- **Asset IDs** — Auto-generated codes for physical items, ready for printed labels
- **Maintenance** — Reminders, recurring schedules, and a log of completed work
- **Electrical panels** — Map circuit breakers, subpanels, and floor plan areas; print a breaker directory
- **Floor plans and paint colors** — Map equipment to floor plan images and record paint by room and surface
- **Homes & Members** — Track multiple properties, invite members, and store home-level photos and documents
- **Mobile app** — Native Android companion app (Kotlin / Jetpack Compose)
- **Multi-user** — Admin and member roles with per-user access

## Quick start

Follow the [installation guide](https://domitara.github.io/domitara/getting-started/installation/) to run
Domitara and PostgreSQL with Docker Compose. The guide also covers Docker with an existing
database and building from source.

## Tech stack

| Component | Stack |
|---|---|
| API | Go, [huma](https://github.com/danielgtaylor/huma), chi, pgx, PostgreSQL |
| Web | React 19, TanStack Router/Query, Mantine |
| Mobile | Native Android — Kotlin, Jetpack Compose |
| Docs | Fumadocs, Next.js static export, GitHub Pages |

This is a monorepo managed with pnpm workspaces + Turborepo; the API and web app build into a single deployable binary/image.

## Local development

See [`CLAUDE.md`](./CLAUDE.md) for repo conventions, or get started quickly with the [Taskfile](./Taskfile.yml):

```bash
task setup     # install dependencies
task db:up     # start dev postgres
task db:migrate
task dev       # run API + web with hot reload
```

### Documentation

With Node.js 22+, pnpm, and Go 1.25+, run the following from the repository root.

```bash
pnpm install --frozen-lockfile
pnpm --filter @app/web build
pnpm --filter @app/docs start
```

Open [the local docs](http://localhost:3001/domitara/). Edit guides in `apps/docs/docs` and
save screenshots in `apps/docs/public/img`. The Go schema exporter uses the web build’s
embedded files and runs without a database. Run `pnpm --filter @app/docs build` to regenerate
the API reference and export the site to `apps/docs/out`.

## License

[MIT](./LICENSE)
