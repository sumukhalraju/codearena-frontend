# Deploy

Import this repository into Vercel. Framework preset: Next.js.

Set these environment variables:

- `NEXT_PUBLIC_API_BASE_URL`
- `NEXT_PUBLIC_WS_BASE_URL`

Do not add a backend to this project. The API and WebSocket are hosted separately.

`output: 'standalone'` is enabled only when `VERCEL` is unset, for a VPS Docker image. Vercel builds leave it off.
