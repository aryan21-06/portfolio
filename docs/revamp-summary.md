# Portfolio Revamp — Summary, Testing & Future Session Guide

**Live URL:** https://aryansewani.vercel.app  
**Admin URL:** https://aryansewani.vercel.app/admin  
**Repository:** `aryan21-06/portfolio`

---

## 1. What Was Built & Cleaned Up

1. **Agentic Repo Cleanup & Documentation**
   - Removed duplicate/unused starter assets in `public/` (including legacy `public/projects/` screenshots and `src/lib/project-media.ts`), retired stale root docs (`hmm.md`, `terminal-portfolio-PRD.md`, `database-schema.md`), and added `.env.example` + an updated `README.md`.
   - Structured `AGENTS.md` as a concise entry map pointing to focused docs in `docs/` (`architecture.md`, `database-schema.md`, `terminal-commands.md`, `admin-and-media.md`, `deployment.md`, and `decisions.md`) so future coding agents load only the context they need.
   - Added Zod schemas (`src/lib/schemas.ts`) as the single validation contract for all Firestore writes.

2. **MOTD Homepage (`/`) & Terminal Shell Rewrite**
   - Redesigned `/` into an **Option A MOTD Dashboard** powered live by Firestore (`about` identity/spec card, availability badge, quick directory navigation pills, featured projects, and latest writing) alongside the interactive command prompt.
   - Split public and admin layouts cleanly into Next.js Route Groups (`src/app/(public)/` vs `src/app/(admin)/`).
   - Extracted pure command resolution and `Tab` autocomplete (with live project/blog slugs) into `src/lib/commands.ts` and rewrote `TerminalShell.tsx` to eliminate full-page reloads (`<Link>` everywhere), duplicate `router.push()` calls, stale loading-state bugs, and fragile `innerHTML` snapshotting.

3. **GFM Technical Markdown & Image Support**
   - Upgraded blog and project rendering (`src/components/portfolio/MarkdownContent.tsx`) to full GitHub-Flavored Markdown with syntax-highlighted code blocks, copy buttons, tables, callouts, and inline images.
   - Built a swappable `MediaStorageAdapter` (`src/lib/media/storage.ts`) targeting a dedicated `media` branch on `aryan21-06/portfolio` (with magic-byte validation in `src/lib/media/validate.ts`), plus automatic Google Drive share-link normalization (`src/lib/media/normalize.ts`) and an **Insert URL** fallback right inside the editor.

4. **Protected `/admin` Control Panel**
   - Built a dedicated CMS at `/admin` with full CRUD for **Blogs** (split Write/Preview Markdown editor, cover image, SEO fields, auto reading-time, draft/published toggle), **Projects**, **Experience**, **Skills**, and **Site & About**.
   - Every save validates via Zod, writes server-side via `firebase-admin`, and calls `revalidatePath()` so changes go live on public routes without a redeploy.
   - Hardened admin auth with Firebase Email/Password sign-in, local `node:crypto` RS256 ID-token verification (`src/lib/auth/firebase-id-token.ts` — avoiding `firebase-admin/auth` ESM runtime issues on Vercel), HMAC-SHA256 `HttpOnly` session cookies, `ADMIN_EMAIL` allowlisting, Next.js 16 `src/proxy.ts` security headers, same-origin CSRF checks, login rate limiting (`429`), and locked-down Firestore security rules (`allow read, write: if false`).

5. **End-to-End CI/CD Pipeline**
   - Added `.github/workflows/ci.yml` (`bun test` → `next typegen` → `tsc --noEmit` → `eslint` → `next build` on `main` pushes/PRs, ignoring `media` branch image uploads) and `.github/pull_request_template.md`.
   - Synced all required Firebase and `ADMIN_EMAIL` environment variables to Vercel (`aryansewani`, Production & Preview) and verified live deployment.

---

## 2. What Was Tested

- **Unit Test Suite (`bun test` — 21 passed, 0 failed across 7 files):**
  - `src/lib/commands.test.ts` — command routing, `cd ..`/`cd ~`/`pwd`/`ls`, context-aware `cat <slug>`, and `Tab` autocomplete.
  - `src/lib/auth/token.test.ts` — HMAC session signing, tampering rejection, wrong secret, and expiration.
  - `src/lib/auth/firebase-id-token.test.ts` — RS256 Firebase ID-token signature, audience, issuer, algorithm, and expiry verification.
  - `src/lib/auth/csrf.test.ts` — same-origin enforcement and cross-origin/cross-site/originless blocking.
  - `src/lib/schemas.test.ts` — blocking `javascript:`, `data:`, and `vbscript:` XSS URLs.
  - `src/lib/media/validate.test.ts` — PNG/JPEG/GIF/WebP/AVIF magic-byte detection and HTML/SVG spoofing rejection.
  - `src/lib/media/normalize.test.ts` — Google Drive share-link rewriting and unsafe protocol rejection.
- **Static & Production Build Gates:** `bunx next typegen`, `bunx tsc --noEmit`, `bun run lint`, and `bun run build` all passed with 0 errors.
- **Adversarial ("Try to Break It") Local Server Audit (22/22 probes passed against `next start`):**
  - Confirmed unauthenticated `/admin/*` redirects (`307`), unauthenticated `/api/admin/*` returns `401`, forged/expired cookies fail (`401`/`307`), `x-middleware-subrequest` proxy-bypass attempts still redirect (`307`), cross-origin CSRF `POST` fails (`403`), malformed JSON returns `400`, brute-force login hits `429`, spoofed HTML-as-PNG upload returns `400`, invalid Firestore doc IDs return `400`, and `javascript:` URLs return `400`.
- **End-to-End Real Login Test (15/15 checks passed):**
  - Authenticated with your real Firebase Auth email/password, exchanged the ID token for a real `HttpOnly` cookie at `POST /api/admin/session`, loaded all 6 `/admin/*` pages (`200`) and all 6 `/api/admin/*` GET endpoints (`200`), and verified logout (`DELETE /api/admin/session` clears the cookie).
- **Firestore & Live Production Verification:**
  - Verified direct public Firestore REST access returns `403` (locked down).
  - Verified GitHub Actions CI passes on `main` and live production smoke checks pass **6/6** on `https://aryansewani.vercel.app` (`/`, `/blogs/om-namah-shivay`, `/resume` → `200`; `/admin` → `307`; `/admin/login` → `200` with `X-Frame-Options: DENY` & `X-Robots-Tag: noindex, nofollow`; `/api/admin/blogs` → `401`).

---

## 3. Non-Technical Guide for Future Agentic Coding Sessions

When you ask an AI agent to add a feature or fix a bug and don't have time to read every line of code, this repo already has built-in guardrails watching your back:

### Built-In Safety Nets (Automatic)
- **Rules File (`AGENTS.md`):** Every AI session reads `AGENTS.md` automatically. It tells the agent to check `docs/` first, keep URLs/Firestore/auth rules intact, and never push or expose secrets.
- **CI Gatekeeper (`.github/workflows/ci.yml`):** Any code pushed to `main` or opened as a PR automatically runs tests, TypeScript checks, linting, and a full build. If an agent breaks something, GitHub Actions turns red.
- **Auth & Database Lock:** Even if someone changes UI code, `/admin` APIs reject requests without your signed cookie + `ADMIN_EMAIL`, and Firestore blocks direct browser reads/writes.

### Your 30-Second Review Checklist (Before Approving a Push)
Even when you're in a hurry, just ask the agent these 3 questions (or check its final output):
1. **"Did all 4 checks pass after your last edit?"** Look for `bun test`, `tsc --noEmit`, `eslint`, and `next build` all passing with 0 errors.
2. **"Run `git status` — are any secret files or unrelated files touched?"** Make sure `.env.local` and `firebase-adminsdk.json` are **never** listed in staged/committed files, and nothing weird was deleted.
3. **"Did you change auth, database fields, or Vercel env vars?"**
   - If the agent added a new feature to `/admin` or changed Firestore fields, make sure it updated `docs/database-schema.md`.
   - If it added a new env var, make sure you add that key to **Vercel → Settings → Environment Variables** too.

### 4 Sensitive Areas (Ask for a Quick Explanation If Touched)
If you see an agent editing any of these, spend 30 seconds asking *"Why did you change this and is it still locked down?"*:
1. `src/proxy.ts` or `src/lib/auth/*` *(controls who can enter `/admin`)*
2. `src/app/api/admin/*` *(controls server write APIs)*
3. `firestore.rules` *(controls direct Firebase access)*
4. `.github/workflows/ci.yml` *(controls automated checks)*

### Copy-Paste Starter Prompt for Future Sessions
Whenever you start a new task later, you can paste this at the end of your request:
> *"Read `AGENTS.md` and the relevant doc in `docs/` before editing. Keep changes minimal, update docs if needed, run `bun test`, `bunx tsc --noEmit`, `bun run lint`, and `bun run build` after your final edit, and do not `git push` until I review."*
