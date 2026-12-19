# Aliyan Drama Stream

Aliyan Drama Stream is a React + Vite + TypeScript PWA backed by a small Node HTTP API. The frontend has no seeded dramas, posters, mock episodes, stock media, Telegram tokens, Supabase service keys, or admin keys. A fresh deployment intentionally shows an empty catalog until an administrator publishes content.

## Run locally

```bash
npm install
cp .env.example .env
npm run server
npm run dev
```

Run the API on `PORT` and set `VITE_API_BASE_URL` in the frontend environment to that API URL. In development, use `VITE_API_BASE_URL=http://localhost:8787`. The frontend only receives the public Supabase URL/anon key if you use them for other client-side Supabase features; the catalog and all protected writes use the Node API.

## Environment values

Copy `.env.example` and replace the example values. Paste real values directly after `=` with **no brackets and no quotes needed**. Never put `TELEGRAM_BOT_TOKEN`, `SUPABASE_SERVICE_KEY`, or `ADMIN_API_KEY` in frontend `VITE_` variables or browser code.

The backend accepts Telegram uploads from the configured administrator (`ADMIN_USER_ID=7824590578`) in a direct message or the configured supergroup (`GROUP_CHAT_ID=-1005823783073`). Caption uploads with this format:

```text
/upload drama-id|episode-number|Episode title|duration-seconds|locked
```

Use `free` instead of `locked` for a free episode. The bot stores Telegram `file_id` and episode metadata in Supabase. Telegram media is served only through `GET /api/stream/:fileId`; the proxy forwards `Range` and returns `206 Partial Content`, `Accept-Ranges`, `Content-Range`, and `Content-Length` when Telegram provides them.

## Database

Run [`schema.sql`](./schema.sql) in Supabase SQL Editor. Public catalog/comment reads are explicitly scoped by RLS policies. All catalog writes, unlock persistence, user progress, and comments pass through the server using the service key; the service key is never bundled into the Vite build.

## API surface

- `GET /api/catalog`
- `GET /api/stream/:fileId`
- `GET /api/admin/verify`
- `POST /api/admin/dramas`
- `DELETE /api/admin/dramas/:id`
- `POST /api/admin/dramas/:dramaId/episodes`
- `DELETE /api/admin/episodes/:id`
- `POST /api/unlock/ad`
- `GET|POST /api/episodes/:id/comments`
- `GET|POST /api/user/state`
- `POST /api/user/progress`
