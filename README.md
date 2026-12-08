# Aryan Sewani — Interactive Terminal Portfolio

A personal portfolio and technical blog built with **Next.js 16 (App Router)**, **React 19**, **Tailwind CSS v4**, and **Firebase (Firestore + Auth)**, featuring a Linux-inspired terminal interface on the public site and a dedicated `/admin` control panel.

## Features

- **URL-driven Terminal Interface:** Visitors can navigate via commands (`cd projects`, `cat blogs/om-namah-shivay`, `resume`, `Tab` autocomplete, `↑`/`↓` history) or normal clickable links without losing shell state or breaking deep links.
- **MOTD Landing Dashboard (`/`):** Displays bio/system spec, availability status, featured projects, latest writing, and quick directory navigation alongside the live prompt.
- **Technical Blog & GFM Markdown:** Supports GitHub-Flavored Markdown, syntax-highlighted code blocks with copy buttons, tables, callouts, and inline images.
- **Protected Admin Control Panel (`/admin`):** Email/password Firebase Auth with `httpOnly` server session cookies (`src/proxy.ts` + server verification), full CRUD for About, Skills, Experience, Projects, and Blogs, live Markdown preview, and instant `revalidatePath` updates.
- **GitHub Media Adapter:** Image uploads from `/admin` are stored on a dedicated `media` branch via the GitHub Contents API behind a swappable `MediaStorageAdapter`, plus automatic Google Drive share-link normalization for pasted URLs.

## Getting Started

1. Copy `.env.example` to `.env.local` and fill in your Firebase, `ADMIN_EMAIL`, and `GITHUB_MEDIA_*` variables (or place `firebase-adminsdk.json` at the repo root for local Admin SDK access).
2. Install dependencies and start the dev server:

```bash
bun install
bun dev
```

## Verification Scripts

```bash
bun test              # Unit tests (command parser & media URL normalizer)
bunx tsc --noEmit     # TypeScript check
bun run lint          # ESLint
bun run build         # Production Next.js build
```

## Documentation

Agent, architecture, and deployment documentation lives in [`AGENTS.md`](./AGENTS.md) and [`docs/`](./docs/) (including the full revamp walkthrough and future-session guide in [`docs/revamp-summary.md`](./docs/revamp-summary.md)).
