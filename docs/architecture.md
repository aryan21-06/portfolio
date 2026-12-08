# Architecture Overview

## Route Groups

- `src/app/layout.tsx` — Root shell (`<html>`, `<body>`, Geist fonts, `globals.css`). No terminal or admin chrome here.
- `src/app/(public)/layout.tsx` — Fetches `getNavigationIndex()` (published project & blog slugs) and wraps public pages in `<TerminalShell>`.
- `src/app/(public)/` — Public portfolio routes:
  - `/` (`page.tsx`) — Option A MOTD Dashboard (`about`, featured `projects`, latest `blogs`)
  - `/about`, `/skills`, `/experience`, `/projects`, `/projects/[slug]`, `/blogs`, `/blogs/[slug]`, `/resume`
- `src/app/(admin)/admin/login/page.tsx` — Public admin sign-in page (Firebase Client Auth -> `POST /api/admin/session`).
- `src/app/(admin)/admin/(protected)/` — Protected admin dashboard wrapped in `AdminShell` after `getAdminSession()` verification.

## Server vs Client Boundaries

- **Server-only:**
  - `src/lib/firebase/admin.ts` (`getAdminDb`, `getAdminAuth`)
  - `src/lib/data.ts` (public & admin Firestore queries + `Timestamp` -> ISO serialization)
  - `src/lib/mutations.ts` (Zod-validated Firestore writes + `revalidatePath`)
  - `src/lib/auth/session.ts` (cookie verification + `ADMIN_EMAIL` allowlist)
  - `src/lib/media/storage.ts` (`MediaStorageAdapter` / GitHub `media` branch uploader)
- **Client-only:**
  - `src/components/terminal/TerminalShell.tsx` (command input, `sessionStorage` history, Tab completion, transient transcript)
  - `src/components/portfolio/CopyLinkButton.tsx`, `CopyCodeButton.tsx`
  - `src/components/admin/*` (forms, Markdown split preview, image uploader)
  - `src/lib/firebase/client.ts` (Firebase Auth browser sign-in)

## Next.js 16 `src/proxy.ts`

Next.js 16 replaces `middleware.ts` with `src/proxy.ts`. It matches `/admin/:path*` (excluding `/admin/login`) and redirects unauthenticated requests lacking the `portfolio_admin_session` cookie to `/admin/login`. Cryptographic cookie verification happens inside `getAdminSession()` on the server.

## Caching & Revalidation

Public pages export `export const revalidate = 3600;` (1 hour). Whenever an admin mutation runs in `src/lib/mutations.ts`, `revalidatePortfolio()` immediately invalidates `/`, `/resume`, the affected collection route, and any dynamic `[slug]` page patterns so updates appear immediately without a redeploy.
