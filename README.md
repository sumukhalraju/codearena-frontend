# CodeArena frontend

This repository is the web client for CodeArena. It is nested in the parent repository `codearena` as the `frontend` submodule.

The parent repository is the rulebook. This repository renders those rules. It does not invent rounds, scores, timers, or endpoints. If a screen needs a behavior the parent docs do not describe, change the parent first.

Start with the parent files:

- `docs/00-start-here.md`
- `docs/01-product.md`
- `docs/09-frontend.md` (the build manual)
- `docs/06-http-api.md`
- `docs/07-realtime.md`
- `contracts/openapi.yaml`
- `contracts/constants.json`

`docs/09-frontend.md` in the parent is the page to follow while changing the arena, the queue, or the result screen. A clone of only this repository still vendors `contracts/` so the HTTP shapes are local. The narrative lives in the parent.

## Run

Node.js 22 and pnpm 9.

```powershell
corepack enable
corepack prepare pnpm@9.15.9 --activate
pnpm install
Copy-Item .env.example .env.local
pnpm dev
```

The dev server listens on port 3000. The API default is `http://localhost:4000`. The WebSocket default is `ws://localhost:4000`. Both are set in `.env.example` as `NEXT_PUBLIC_API_BASE_URL` and `NEXT_PUBLIC_WS_BASE_URL`.

```powershell
pnpm typecheck
pnpm test
pnpm build
```

`pnpm test` runs the clock and match-store unit tests. Production builds use Next `output: 'standalone'` only when `VERCEL` is unset, so a VPS image can run `node server.js` and a Vercel import does not. See `DEPLOY.md`.

## Stack

- Next.js App Router, TypeScript strict (`strict`, `noUncheckedIndexedAccess`, `exactOptionalPropertyTypes`)
- Tailwind CSS
- Monaco through `@monaco-editor/react`, bundled, loaded with `ssr: false`
- TanStack Query for HTTP reads that are not the live match
- Zod on HTTP and WebSocket payloads
- The platform `WebSocket`. Not Socket.IO

## Hard rules

- The access token stays in memory (`src/lib/auth/token.ts`). The refresh token is an `HttpOnly` cookie set by the API. This app never writes either to `localStorage`. Refresh uses `credentials: 'include'`.
- Submit goes to REST with an `Idempotency-Key` created before the request and reused if that request is retried.
- The socket is for server push. A dropped socket does not block submit. Poll `GET /matches/{id}` until the socket is back.
- Do not show opponent source, the correct option, or hidden tests during an active round.
- Do not compute the official score on the client.
- `contracts/` is vendored from the parent. Regenerate `src/lib/api/openapi.ts` with `pnpm generate:api` when that copy changes.

## Routes

`/`, `/login`, `/signup`, `/forgot-password`, `/reset-password`, `/dashboard`, `/play/quick`, `/play/queue`, `/lobby/new`, `/lobby/join`, `/lobby/{code}`, `/match/{id}`, `/match/{id}/result`, `/players/{username}`, `/leaderboard`, `/me/history`, `/me/settings`, `/setter/problems`, `/setter/problems/new`, `/setter/problems/{id}`.
