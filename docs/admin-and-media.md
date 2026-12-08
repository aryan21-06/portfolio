# Admin Control Panel & Media Storage

## Authentication Flow
1. The admin signs in at `/admin/login` using Firebase Client Auth (`signInWithEmailAndPassword`).
2. The browser sends the resulting Firebase ID token to `POST /api/admin/session`.
3. The server verifies the Firebase ID token locally against Google's RS256 public keys (`verifyIdToken(idToken, false)` — avoiding Firebase Auth Admin IAM requirements), checks `isAllowedAdminEmail(email)` against `process.env.ADMIN_EMAIL`, and sets an HMAC-SHA256 signed `httpOnly`, `sameSite=lax` session cookie (`portfolio_admin_session`, 5-day TTL).
4. `src/proxy.ts` redirects requests under `/admin/*` (except `/admin/login`) without that cookie.
5. Every protected Server Component layout/page and `/api/admin/*` route verifies the HMAC signature, expiry, and `ADMIN_EMAIL` allowlist via `getAdminSession()`.

## Admin API Routes
- `POST / DELETE /api/admin/session` — Create or clear admin session cookie (rate-limited + same-origin guarded)
- `GET / POST /api/admin/media` — Check GitHub upload readiness or upload image (PNG, JPEG, WebP, GIF, AVIF validated by magic bytes; max 3 MB) via `getMediaStorage()` (defaults owner/repo to `aryan21-06/portfolio` so only `GITHUB_MEDIA_TOKEN` is required)
- `GET / PUT /api/admin/about`
- `GET / POST /api/admin/skills` & `PUT / DELETE /api/admin/skills/[id]`
- `GET / POST /api/admin/experience` & `PUT / DELETE /api/admin/experience/[id]`
- `GET / POST /api/admin/projects` & `PUT / DELETE /api/admin/projects/[id]`
- `GET / POST /api/admin/blogs` & `PUT / DELETE /api/admin/blogs/[id]`

## Media Storage & URL Normalization
- **Storage adapter (`src/lib/media/storage.ts`):** `MediaStorageAdapter` abstracts image uploads. `GitHubMediaStorageAdapter` commits uploaded binaries to a dedicated `media` branch (auto-creating the branch from the default branch if missing) under `uploads/{folder}/{YYYY-MM}/{timestamp}-{filename}` and returns an immutable jsDelivr commit-SHA CDN URL (or raw GitHub URL if `GITHUB_MEDIA_CDN=raw`).
- **URL normalization (`src/lib/media/normalize.ts`):** `normalizeImageUrl()` sanitizes URLs (blocking `javascript:`/`data:`) and automatically rewrites Google Drive share links (`drive.google.com/file/d/<ID>/...`, `?id=<ID>`) to `https://lh3.googleusercontent.com/d/<ID>=w1600`.
