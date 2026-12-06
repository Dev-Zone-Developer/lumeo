# Lumeo

A video discovery and streaming site built entirely with **Next.js** (App Router, TypeScript). Pages, API routes, authentication, uploads, and video streaming all run in one Node process. Structured data lives in **PouchDB** on the server's disk; video and thumbnail files live in local folders.

Stack: Next.js 16, React 19, Tailwind CSS 4, shadcn/ui-style components (Radix primitives), Lucide icons, Framer Motion, `next-themes`, `pouchdb-node` + `pouchdb-find`, `busboy`, `jose`, `bcryptjs`, `zod`. Package manager: pnpm.

## Features

**Public site** — Home (categories, search, newest/popular, featured row, load more), Trending, Shorts (vertical snap-scroll player), Watch (custom player + related videos), History (this browser only), Settings, Earn Money (informational, nothing is faked), Feedback. Dark theme by default, light theme available. Desktop sidebar (collapsible, remembered), mobile header and bottom navigation.

**Admin (`/admin`)** — protected by sign-in: dashboard, upload (drag and drop, progress, thumbnail preview), video list (search, filters, pagination, publish/unpublish, delete confirmation), edit, and a feedback inbox.

**Player** — play/pause, seek, volume, speed, fullscreen, picture-in-picture, keyboard shortcuts (see Settings page), autoplay and default volume preferences.

**Navigation feedback** — a slim top progress bar that starts on link click and finishes when the route renders (navigations faster than ~90 ms never show it), plus `loading.tsx` skeletons and a subtle page fade.

## Requirements

- Node.js 20.9 or newer (22 LTS recommended)
- pnpm (`npm i -g pnpm`)
- Linux x64 is the tested target. `leveldown` ships prebuilt binaries; if your platform needs to compile it, install `build-essential` and `python3`.

## Local development

```bash
pnpm install
cp .env.example .env.local
```

Edit `.env.local`. For local work the quickest setup is:

```
SESSION_SECRET=any-random-string-at-least-32-characters-long
ADMIN_USERNAME=admin
ADMIN_PASSWORD=choose-a-password      # dev only, ignored in production
```

```bash
pnpm dev          # http://localhost:3000
pnpm typecheck
pnpm lint
pnpm build && pnpm start
```

Sign in at `/admin/login`. A fresh install has no videos; upload some from `/admin/videos/new`. Nothing is seeded except the eight categories.

> pnpm 10+ blocks native build scripts by default. `pnpm-workspace.yaml` already allows `leveldown` to build.

## Configuration (`.env`)

| Variable | Purpose |
|---|---|
| `SESSION_SECRET` | Required in production. 32+ random characters (`openssl rand -base64 48`). |
| `ADMIN_USERNAME` / `ADMIN_EMAIL` | Sign-in name (and optional email). Case-insensitive. |
| `ADMIN_PASSWORD_HASH_B64` | Required in production. Create with `pnpm hash-password "your password"`. The base64 form avoids `$` expansion problems in `.env` files. |
| `STORAGE_DIR` | Where databases and uploads live. Default `./storage`. Use an absolute path on a VPS. |
| `MAX_VIDEO_UPLOAD_MB` | Default 2048. |
| `MAX_THUMBNAIL_UPLOAD_MB` | Default 5. |
| `NEXT_PUBLIC_SITE_NAME`, `DEFAULT_CREATOR_NAME` | Branding. |
| `COOKIE_SECURE` | Defaults to true in production. Only set `false` if you serve plain HTTP. |
| `SESSION_HOURS` | Admin session lifetime. Default 12. |

Admin passwords are never stored in PouchDB. Plain-text `ADMIN_PASSWORD` works only outside production.

## How it works

**Storage layout**

```
storage/
├── database/{videos,categories,feedback,analytics}/   PouchDB (LevelDB) data
└── uploads/{videos,thumbnails,temp}/                  media files (outside /public)
```

**Database** — Four PouchDB databases, opened once per process in server-only modules (`lib/database/*`). The browser never talks to PouchDB. Writes use the current `_rev` and retry on revision conflicts; `auto_compaction` keeps frequent view-count updates from bloating disk. Mango indexes exist for status, slug, category and type.

The video list (search, filter, sort, pagination) is served from an in-memory snapshot of the video metadata documents. It is loaded once, dropped on any write, and patched in place for view counts. This is deliberate: PouchDB's query engine cannot combine arbitrary filters, text search and sort efficiently. It is fine for thousands of videos (metadata only, never video bytes). For a very large catalogue, move listing onto purpose-built views.

**Uploads** — `POST /api/upload` streams the multipart body to `storage/uploads/temp` with busboy, so memory stays flat regardless of file size (a 1.2 GB test upload peaked about 50 MB above idle). Files are accepted only after their real header bytes match MP4/MOV/WebM or JPG/PNG/WebP, are renamed to a generated ID, and then recorded in PouchDB. Failed or cancelled uploads clean up their temp files. The browser captures the video's duration and a thumbnail frame, so no ffmpeg is required on the server.

**Streaming** — `GET /api/videos/[id]/stream` looks the file up from the database (never from user input), re-validates the path, and serves `200`/`206`/`416` with `Content-Range` and `Accept-Ranges`, reading only the requested byte range. Drafts are visible only to a signed-in admin. Next.js removes `Content-Length` from streamed responses; browsers seek correctly using `Content-Range`.

**Views and trending** — A view counts after ~5 seconds of playback, at most once per visitor per video per 30 minutes. Trending score is `views / (age_in_days + 2)^1.5`. A video earns the "Trending" badge only with 5 or more views; the Trending page lists only videos that have been watched. Nothing is invented.

**Security** — httpOnly, SameSite=Lax signed session cookie (`jose`); bcrypt password check with equalised timing; `proxy.ts` gates `/admin/*`, and every admin page and API route re-validates the session; same-origin (CSRF) checks on mutating requests; zod validation and text sanitising on all input; in-memory rate limits on login, feedback and views; path-traversal-proof file resolution; security headers; admin pages are `noindex`.

`/api/upload` is intentionally excluded from `proxy.ts` (that layer buffers request bodies and would break large uploads); it authenticates inside the route instead.

**Not included / coming soon** — multiple video qualities (the quality preference is saved but every video plays its original file), payments or earnings, user accounts, comments. The Earn Money page says this plainly.

## Deploying to a VPS (e.g. Hostinger)

PouchDB/LevelDB locks its directory, so run **exactly one** Node process on a **persistent disk**. Do not use Vercel or other serverless hosting.

```bash
# 1. Server prerequisites (Ubuntu/Debian)
curl -fsSL https://deb.nodesource.com/setup_22.x | sudo bash - && sudo apt-get install -y nodejs nginx rsync
sudo npm i -g pnpm pm2

# 2. App
sudo mkdir -p /srv/lumeo /var/lib/lumeo && sudo chown -R $USER /srv/lumeo /var/lib/lumeo
git clone <your-repo> /srv/lumeo && cd /srv/lumeo
pnpm install --frozen-lockfile
cp .env.example .env     # set SESSION_SECRET, ADMIN_*, STORAGE_DIR=/var/lib/lumeo
pnpm hash-password "your strong password"     # paste the output line into .env
chmod 600 .env && chmod 700 /var/lib/lumeo
pnpm build

# 3. Run with PM2 (fork mode, 1 instance), restart on reboot
pm2 start deploy/ecosystem.config.cjs
pm2 save && pm2 startup     # run the command it prints

# 4. Nginx + HTTPS
sudo cp deploy/nginx.conf /etc/nginx/sites-available/lumeo     # edit server_name
sudo ln -s /etc/nginx/sites-available/lumeo /etc/nginx/sites-enabled/
sudo nginx -t && sudo systemctl reload nginx
sudo apt-get install -y certbot python3-certbot-nginx && sudo certbot --nginx -d example.com
```

The Nginx file streams uploads without buffering, passes Range requests through, raises the body limit to match `MAX_VIDEO_UPLOAD_MB`, and adds a login rate limit. If you change the upload limit, change `client_max_body_size` too. If the site is behind another proxy or CDN, make sure it overwrites `X-Forwarded-For` (rate limits rely on it).

**Updating**

```bash
cd /srv/lumeo && git pull && pnpm install --frozen-lockfile && pnpm build && pm2 restart lumeo
```

## Backups

`scripts/backup.sh` archives the database (stopping the app for a few seconds so LevelDB files are consistent) and keeps an incremental rsync mirror of `uploads/`.

```bash
STORAGE_DIR=/var/lib/lumeo BACKUP_DIR=/var/backups/lumeo ./scripts/backup.sh

# nightly at 03:30
30 3 * * *  STORAGE_DIR=/var/lib/lumeo /srv/lumeo/scripts/backup.sh >> /var/log/lumeo-backup.log 2>&1
```

Database archives older than `KEEP_DAYS` (default 14) are pruned. By default files deleted on the site stay in the mirror; set `MIRROR_DELETE=true` to prune them. Copy `BACKUP_DIR` off the server too (another host, object storage, or Hostinger snapshots).

**Restore**

```bash
STORAGE_DIR=/var/lib/lumeo ./scripts/restore.sh \
  /var/backups/lumeo/database/database-2026-12-01-033000.tar.gz \
  /var/backups/lumeo/uploads-mirror
```

The current database is moved to `database.before-restore-<time>`, never deleted.

## Project layout

```
app/(public)/…        public pages          app/admin/…     admin (login + protected panel)
app/api/…             route handlers        proxy.ts        admin gate
components/{layout,video,admin,ui,providers}
lib/{database,auth,storage,services,utils,client}
deploy/               PM2 + Nginx           scripts/        password hash, backup, restore
```
#   l u m e o  
 