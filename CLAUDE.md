# mediateka-api

REST API for a personal media list: books, movies, series and games. Express 5, Prisma 7 on SQLite, Zod 4. TypeScript runs directly in Node 24 through type stripping, with no build step.

## Checks

Run all three after every change. All three pass on a clean tree.

- `npm run typecheck`
- `npm run lint`
- `npm run format:check`

## Reuse before you add

Extend these helpers and schemas. Add a new one only when none of them fits.

Helpers:

- `validate({ body, query, params })` in `src/middleware/validate.ts`: parses the request with Zod. The parsed body replaces `req.body`. The parsed query goes to `res.locals.query`, and the parsed params go to `res.locals.params`. Controllers read them from there, because `req.query` is a getter in Express 5.
- `authenticate` and `getAuthUser(res)` in `src/middleware/authenticate.ts`: put the current user into `res.locals.user`, then read it with a type. The same file has `readSessionToken`, `setSessionCookie` and `clearSessionCookie`.
- `hashToken` in `src/helpers/hash-token.ts`: SHA-256 of a session token. The DB stores only the hash.
- `applyCompletionRule` in `src/media/completion-rule.ts`: the single source of truth for `status`, `rating` and `completedAt`. Every create and update of a media item goes through it.
- `createError(status, message)` from `http-errors`: every HTTP error in services and middleware.
- `mediaSelect` in `src/media/media.service.ts`: the response shape of a media item. It leaves out `userId`.

Schemas:

- `src/auth/auth.schema.ts`: `registerSchema`, `loginSchema`. Email is lowercased.
- `src/media/media.schema.ts`: `mediaTypeSchema`, `mediaStatusSchema`, `ratingSchema`, `createMediaSchema`, `updateMediaSchema`, `listMediaQuerySchema`, `mediaIdParamsSchema`, `mediaSortFieldSchema`, `sortOrderSchema`.
- Derive request types with `z.infer` from these schemas.

## Conventions

- Each feature folder (`src/auth`, `src/media`) has a router, a controller, a service and a schema. Controllers stay thin. Services hold the logic and the Prisma calls.
- `src/docs` has only a router: it serves the Swagger UI page and `docs/openapi.yaml`, and has no logic.
- When you add or change an endpoint (path, parameters, body, status, response or validation rule), update `docs/openapi.yaml` in the same change.
- Body schemas are `z.strictObject`, so unknown fields give 400.
- Scope every media query by owner: `where: { id, userId }`. Another user's item gives 404, the same as a missing one.
- Relative imports end in `.ts`. Type-only imports use `import type`.
- Import Prisma enums and types from `generated/prisma`. That folder is generated and gitignored.

## Pitfalls

- Express 5 forwards rejected promises from async handlers to `errorHandler`. Throw errors directly; there are no async wrappers.
- `errorHandler` (`src/middleware/error-handler.ts`) puts every `HttpError` with status 400 under `errors.body`. For an error on one field, throw a `ZodError` with that field in `path`, as `completion-rule.ts` does for `rating`.
- `tsconfig.json` sets `erasableSyntaxOnly`. Use union types and `as const` objects; TypeScript `enum`, `namespace` and constructor parameter properties fail the typecheck.
- Prisma error codes map to HTTP errors in the services: `P2002` to 409 (`auth.service.ts`), `P2025` to 404 (`media.service.ts`).
- The Swagger UI page loads its CSS and JS by relative paths, so `/docs` must redirect to `/docs/` (`src/docs/docs.router.ts`). Without the trailing slash the browser requests them from the site root, where they do not exist.

## Docs

- `PRD.md`: what the product does and its business rules. Read it before you change how an endpoint, a validation rule or the completion rule behaves, and when a task touches one of its open questions.
- `specs/`: one spec per feature, `specs/<feature>.md`. Read the feature's spec before you implement or change that feature.
- `docs/openapi.yaml`: the OpenAPI description of every endpoint, served at `/docs`. A change to an endpoint and the matching change to `docs/openapi.yaml` land in the same change.
- `ROADMAP.md`: planned tasks in priority order. Read it when you pick the next task or when a change touches a planned feature.
