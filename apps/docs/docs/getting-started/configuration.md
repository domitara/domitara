---
title: Configuration
description: Environment variables, persistent storage, and HTTPS settings for Domitara.
---

Domitara is configured entirely via environment variables. Copy `.env.example` to `.env` for local development, or set these as environment variables / Docker secrets in production.

## Required

| Variable | Description |
|----------|-------------|
| `DATABASE_URL` | PostgreSQL connection string, e.g. `postgres://user:pass@host:5432/domitara?sslmode=disable` |
| `JWT_SECRET` | Secret used to sign JWT session tokens. **Must be at least 32 characters.** Generate one with `openssl rand -hex 32`. |

## Optional

| Variable | Default | Description |
|----------|---------|-------------|
| `PORT` | `8080` | Port the HTTP server listens on |
| `ENV` | `development` | Set to `production` to enable secure cookies and hide API docs |
| `UPLOAD_DIR` | `./data/uploads` | Directory for uploaded photos and documents. For Docker, set this to the path where you mount a persistent volume. |
| `ALLOWED_ORIGINS` | *(empty)* | Comma-separated list of additional CORS origins to allow (e.g. `https://home.example.com`) |
| `SHOW_API_DOCS` | `false` | Set to `true` to expose `/openapi.json` and `/docs` in production |
| `SECURE_COOKIES` | `true` in production, otherwise `false` | Overrides the auth cookie’s `Secure` flag. Keep it enabled for HTTPS deployments. |

## Production checklist

- Use a strong, randomly generated `JWT_SECRET` (at least 32 chars).
- Set `ENV=production` — this enables `Secure` on auth cookies and hides the OpenAPI schema endpoint.
- Mount a persistent volume at `UPLOAD_DIR` and back up both that directory and the PostgreSQL database.
- Give your dedicated PostgreSQL user permission to run migrations in the Domitara database. The app runs migrations at startup.
- Put the app behind a reverse proxy (nginx, Caddy, Traefik) that terminates TLS.
- Set `ALLOWED_ORIGINS` if a browser client calls the API from a separate origin.

## Example `.env`

```bash
DATABASE_URL=postgres://domitara:secret@localhost:5432/domitara?sslmode=disable
JWT_SECRET=a-very-long-random-string-you-generated-with-openssl
PORT=8080
ENV=production
ALLOWED_ORIGINS=https://home.example.com
```
