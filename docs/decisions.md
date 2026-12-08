# Architectural Decision Records (ADRs)

## ADR-001: Dedicated GitHub `media` Branch Behind `MediaStorageAdapter`
- **Context:** Firebase Storage requires upgrading to the Blaze plan (credit card). We want zero-cost uploads from `/admin` now without polluting `main` or triggering Vercel rebuilds on every image upload.
- **Decision:** Store uploaded images in a separate `media` branch via the GitHub Contents API behind a `MediaStorageAdapter` interface (`src/lib/media/storage.ts`), plus support pasted URLs with automatic Google Drive link rewriting (`src/lib/media/normalize.ts`).
- **Consequence:** Swapping to Cloudinary, Cloudflare R2, or Vercel Blob later requires changing only `src/lib/media/storage.ts`.

## ADR-002: Next.js Route Groups for Public vs Admin Shells
- **Context:** Public visitors expect the Linux terminal chrome (`TerminalShell`), whereas `/admin` needs a clean, productive CMS layout.
- **Decision:** Partition routes into `src/app/(public)/` and `src/app/(admin)/` with separate layouts while sharing `src/app/layout.tsx` for fonts and CSS.
- **Consequence:** Navigating between public and admin stays cleanly isolated without terminal input chrome getting in the way of editing.

## ADR-003: Pure Command Registry & Live RSC Rendering (No DOM Snapshotting)
- **Context:** Snapshotting `innerHTML` into `dangerouslySetInnerHTML` broke React links/buttons in history, and `loading.tsx` transitions desynced `previousPathname` checks.
- **Decision:** Keep `TerminalShell` transcript entries lightweight (command breadcrumbs + local command output) and always render live Next.js `{children}` directly.
- **Consequence:** Client navigation, `<Link>`, `CopyLinkButton`, and `loading.tsx` streaming stay reliable and testable.

## ADR-004: GFM Markdown Strings over TipTap JSON
- **Context:** Existing Firestore blog/project `content` fields are Markdown strings.
- **Decision:** Keep `content` as Markdown strings, add Zod validation (`src/lib/schemas.ts`), and upgrade public rendering to `react-markdown` + `remark-gfm` + `rehype-highlight` with a split Write/Preview admin editor.
- **Consequence:** Zero breaking database migrations while supporting technical code blocks, tables, and inline images.
