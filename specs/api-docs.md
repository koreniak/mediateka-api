# API documentation

## Goal

A developer opens one page in the browser, reads how every endpoint of the API behaves, and tries the endpoints from that page. The page shows an OpenAPI description kept in `docs/openapi.yaml`. The description always matches the code: a change to an endpoint and the matching change to the description land together.

## Behaviour

Done when every item below holds.

### The page and the file

- `GET /docs` opens a Swagger UI page that shows the description. The server redirects `/docs` to `/docs/` with `301`, because the page loads its own CSS and JS by relative paths.
- `GET /docs/openapi.yaml` returns the description itself.
- Under `/docs` the server serves only the page, `openapi.yaml` and the files the page loads. Any other path or method under `/docs` gives `404` with `{ message: "Route not found" }`, the same as any unknown route.
- Both work without a session.
- Both work for every `NODE_ENV`.
- `README.md` has a section that gives the address `http://localhost:3000/docs`.
- `CLAUDE.md` states the rule: a change to an endpoint and the matching change to `docs/openapi.yaml` land in the same change.

### Coverage

- The description covers every endpoint the API has: `POST /auth/register`, `POST /auth/login`, `POST /auth/logout`, `GET /auth/me`, `GET /media`, `POST /media`, `GET /media/{id}`, `PATCH /media/{id}`, `DELETE /media/{id}`.
- For each endpoint it gives the parameters, the request body, the success status and the success body, exactly as the API behaves now.

### Session

- Each endpoint that needs a session is marked as requiring the `session` cookie: `GET /auth/me` and every `/media` endpoint.
- "Try it out" works for those endpoints after the developer calls `POST /auth/login` (or `POST /auth/register`) on the same page. The browser keeps the `session` cookie and sends it with the next requests. The developer never types a token.

### Errors

- Each endpoint lists only the error statuses it can return, each with the body schema and one example:
  - `400`: `{ message, errors: { <field>: [<message>] } }`. A problem with the body as a whole sits under the key `body`.
  - `401`: `{ message }`, for a missing or expired session, and for a wrong email or password on login.
  - `404`: `{ message }`, for a media item that does not exist or belongs to another user.
  - `409`: `{ message }`, for an email that is already taken.
- `500` (`{ message: "Internal server error" }`) is described once, as a response shared by every endpoint.
- The description states once that an unknown route gives `404` with `{ message: "Route not found" }`.

### Rules stated in the description

Each rule sits, as a short text, on the field or the endpoint it concerns:

- A media type is `book`, `movie`, `series` or `game`. A status is `planned`, `in_progress` or `completed`. A new item without a status is `planned`.
- A title has 1 to 100 characters after trimming. A password has at least 8 characters. Email case does not matter.
- A rating is an integer from 1 to 5, and only a completed item can have one. A rating on an item that is not completed gives `400` on the field `rating`.
- When an item stops being completed, the server removes its rating and `completedAt`.
- Only the server sets `completedAt`: it sets it when the item becomes completed.
- An unknown field in a request body gives `400`.
- `PATCH /media/{id}` needs at least one field.
- The list is sorted newest first, filters by `status`, and paginates with `page` and `perPage`.
- Another user's item gives `404`, the same as an item that does not exist.

The description states only current behaviour. It leaves out the open questions of `PRD.md`.

### Examples

- `POST /auth/login`: the demo user, `demo@example.com` / `password123`, so login through "Try it out" works right after `npm run db:reset`.
- `POST /auth/register`: an email the seed does not hold, such as `new-user@example.com`, so the example does not give `409`.
- Media items: made-up but plausible, such as a completed book with rating `5` and a `completedAt`.

## Edge cases

- After `POST /auth/logout` on the page, the endpoints that need a session give `401` in "Try it out".
- `POST /auth/logout` works with or without a session and gives `204` either way; the description does not mark it as requiring the cookie.
- After `npm run db:reset` the demo user's old sessions are gone; "Try it out" gives `401` until the developer logs in again.
- A new user created through `POST /auth/register` on the page gets a session at once, the same as after login.
- With `NODE_ENV=production` the page and the file still open, but "Try it out" may lose the session on plain `http://localhost`, because the `session` cookie is `Secure` in that mode. This is accepted.

## Out of scope

- Any change to how an endpoint behaves. The description documents the API as it is.
- An automatic check that the description matches the code, such as a test that compares responses with `docs/openapi.yaml`.
- A description of `/docs` and `/docs/openapi.yaml` inside `docs/openapi.yaml`.
- Working without internet access.
- A working "Try it out" session with `NODE_ENV=production`.
- Any change to `PRD.md`. It holds the product requirements: who the product is for, what it does and the rules for its data. The docs page is a developer tool, not a product feature.

## Open questions

None.
