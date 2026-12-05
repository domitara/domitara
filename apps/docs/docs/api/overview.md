---
title: API Overview
description: Authenticate and make requests to your self-hosted Domitara server.
---

Domitara’s REST API is rooted at `/api/v1` on your server. Request and response bodies
generally use JSON. Upload operations use multipart form data. Browse the
[endpoint reference](./reference/index.md) for individual request and response schemas.

## Authentication

- **Browser session.** `POST /api/v1/auth/login` sets an HTTP-only `token` cookie that the
  browser sends on subsequent requests.
- **API clients.** Read the `token` and `refresh_token` values from the login response’s
  `Set-Cookie` headers. Send the access token as `Authorization: Bearer <token>`. To renew it,
  send `refresh_token` in the JSON body of `POST /api/v1/auth/refresh` and save both new
  cookie values from the response headers.
- **Home selection.** For home-scoped requests, send the target home ID in the
  `X-Active-Home` header when you need to select a particular home. Use
  `GET /api/v1/homes` to find the homes your account can access.

For example, to list items from a particular home:

```bash
curl --fail \
  -H "Authorization: Bearer ${DOMITARA_TOKEN}" \
  -H "X-Active-Home: ${HOME_ID}" \
  https://home.example.com/api/v1/items
```

## Interactive docs

On your own Domitara server, open `/docs` for interactive API documentation or request
`/openapi.json` for the schema. Development instances expose these by default. To enable
them in production, set `SHOW_API_DOCS=true` and restart the server.

## Uploads

The server handles multipart uploads separately from the generated OpenAPI reference.
Send one file per request with `Content-Type: multipart/form-data` and authenticate as
for other API requests. A successful upload returns HTTP 201 and a JSON record for the file.

| Route | File field | Additional fields |
| --- | --- | --- |
| `POST /api/v1/homes/{id}/photos` | `photo` | |
| `POST /api/v1/homes/{id}/documents` | `document` | `document_type` for a home document category |
| `POST /api/v1/items/{itemId}/photos` | `photo` | |
| `POST /api/v1/items/{itemId}/documents` | `document` | |

Photos accept JPEG, PNG, and WebP. Documents accept the same image types and PDF.

## Rate limits

- 100 requests per minute per IP across the server.
- 5 login requests per minute per IP.
