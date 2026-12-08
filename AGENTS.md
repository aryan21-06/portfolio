<!-- BEGIN:nextjs-agent-rules -->

# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

# Repository Guide for Coding Agents

## Stack
- **Framework:** Next.js `16.3.5` (App Router, `src/app/`), React `19.2.8`, TypeScript `5`, Tailwind CSS `v4`
- **Package Manager & Test Runner:** `bun` (`bun@1.4.2`)
- **Backend & Data:** Firebase Admin SDK (Firestore + ID token verification) & Firebase Client Auth (admin sign-in)
- **Markdown & Validation:** `zod`, `react-markdown`, `remark-gfm`, `rehype-highlight`, `lucide-react`

## Hard Invariants
1. **URL is the source of truth (public site):** Public routes under `src/app/(public)/` are Server Components backed by Firestore. `TerminalShell` renders route `{children}` directly—never snapshot DOM with `innerHTML` or store canonical page content only in React state.
2. **Route Group separation:** Public routes live in `src/app/(public)/` (uses `TerminalShell`); admin routes live in `src/app/(admin)/` (uses `AdminShell`). Root `src/app/layout.tsx` owns only `<html>`, `<body>`, fonts, and `globals.css`.
3. **Server-only Firestore & mutations:** All Firestore reads (`src/lib/data.ts`) and writes (`src/lib/mutations.ts`) are `import "server-only"`. Every mutation must validate payloads with Zod (`src/lib/schemas.ts`) and call `revalidatePortfolio(...)` via `revalidatePath`.
4. **Defense-in-depth admin auth:** `src/proxy.ts` (Next.js 16 replacement for `middleware.ts`) checks for session cookie presence on `/admin/:path*`, AND every protected `/admin` Server Component (`requireAdminPageSession()`) and `/api/admin/*` route (`withAdminAuth()`) independently verifies same-origin CSRF, the HMAC session cookie, and the `ADMIN_EMAIL` allowlist.
5. **Swappable media storage:** Image uploads go through `getMediaStorage()` (`src/lib/media/storage.ts`, currently GitHub `media` branch, magic-byte validated by `detectImageType()`). Pasted URLs pass through `normalizeImageUrl()` (`src/lib/media/normalize.ts`).
6. **Secrets:** Never commit `.env*` or `firebase-adminsdk.json`, and never print secret values in logs or responses.

## Focused Documentation (Progressive Disclosure)
Read only the doc relevant to your task:
- `docs/architecture.md` — Route groups, server/client boundaries, `src/proxy.ts`, caching & revalidation map
- `docs/database-schema.md` — Canonical Firestore collections, serialization, and Zod schema alignment
- `docs/terminal-commands.md` — Command registry (`src/lib/commands.ts`), Tab completion, and shell transcript rules
- `docs/admin-and-media.md` — Auth session flow, admin API routes, Markdown editor, and `MediaStorageAdapter`
- `docs/deployment.md` — CI/CD workflow (`.github/workflows/ci.yml`), Vercel env vars, `firestore.rules`, and release/rollback steps
- `docs/decisions.md` — Architectural Decision Records (ADRs)
- `docs/revamp-summary.md` — Complete revamp summary, test coverage, and non-technical guide for future sessions

## Agent Workflow & Release Rules
1. **Plan & Scope:** Read the relevant `docs/*.md` file and inspect target files before editing. Check `node_modules/next/dist/docs/` before touching Next.js 16 APIs (`proxy.ts`, `revalidatePath`, Route Groups).
2. **Implement & Test:** Keep business logic pure and unit-tested (`src/lib/*.test.ts`). Never duplicate auth, validation, or URL sanitization logic.
3. **Sync Documentation:** Update the matching `docs/*.md` file whenever you change routes, Firestore fields, commands, env vars, or deployment config.
4. **Verify Before Hand-off:** All four checks must pass locally after your final edit:
   ```bash
   bun test
   bunx tsc --noEmit
   bun run lint
   bun run build
   ```
5. **Release Discipline:** Never run `git push`, deploy, or mutate production Firestore data unless the user explicitly asks.
