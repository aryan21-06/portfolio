# Deployment & Release Pipeline

## End-to-End Pipeline Overview

```text
Local Dev (bun dev)
  -> Feature branch / PR
  -> GitHub Actions CI (.github/workflows/ci.yml)
       runs: bun test -> tsc --noEmit -> lint -> next build
  -> Merge to main
  -> Vercel Production Deployment (auto-triggered on main)
  -> Post-deploy smoke verification
```

- **Media isolation:** Image uploads from `/admin` target the `media` branch (`GITHUB_MEDIA_BRANCH=media`). Because CI and Vercel production track `main`, uploading blog/project images never triggers unnecessary CI runs or production rebuilds.
- **CI prerender fallback:** `.github/workflows/ci.yml` sets `CI_SKIP_FIRESTORE_PRERENDER=1` so PR builds succeed even before `FIREBASE_*` secrets are added to GitHub Actions. Production/Vercel never sets this flag, so missing credentials fail loudly.

---

## Vercel Environment Variables

Add all of these in **Vercel Project Settings -> Environment Variables** (Production & Preview):

| Variable | Required | Notes |
|---|---|---|
| `NEXT_PUBLIC_FIREBASE_API_KEY` | Yes | Browser Firebase Auth config |
| `NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN` | Yes | Browser Firebase Auth config |
| `NEXT_PUBLIC_FIREBASE_PROJECT_ID` | Yes | Browser Firebase Auth config |
| `NEXT_PUBLIC_FIREBASE_APP_ID` | Yes | Browser Firebase Auth config |
| `FIREBASE_PROJECT_ID` | Yes | From `firebase-adminsdk.json` (`project_id`) |
| `FIREBASE_CLIENT_EMAIL` | Yes | From `firebase-adminsdk.json` (`client_email`) |
| `FIREBASE_PRIVATE_KEY` | Yes | From `firebase-adminsdk.json` (`private_key`, keep `\n` escapes) |
| `ADMIN_EMAIL` | Yes | Single Firebase Auth email allowed into `/admin` |
| `GITHUB_MEDIA_TOKEN` | Yes (for uploads) | Fine-grained PAT scoped to `aryan21-06/portfolio` (`Contents: Read and write`) |
| `ADMIN_SESSION_SECRET` | Optional | Overrides derived HMAC signing key for admin cookies |
| `GITHUB_MEDIA_OWNER` / `REPO` / `BRANCH` / `CDN` | Optional | Default to `aryan21-06` / `portfolio` / `media` / `jsdelivr` |

> **Important:** `firebase-adminsdk.json` is gitignored and never deployed, so `FIREBASE_PROJECT_ID`, `FIREBASE_CLIENT_EMAIL`, and `FIREBASE_PRIVATE_KEY` are mandatory on Vercel.

---

## GitHub Media Token Setup

1. Open GitHub **Settings -> Developer settings -> Personal access tokens -> Fine-grained tokens**.
2. Create a token scoped **only** to repository `aryan21-06/portfolio`.
3. Grant **Repository permissions -> Contents: Read and write**.
4. Save the token as `GITHUB_MEDIA_TOKEN` in `.env.local` and Vercel. The `media` branch is created automatically on first upload.

---

## Firestore Security Rules

All portfolio reads and writes run server-side through `firebase-admin`, so client-SDK Firestore access should stay locked down.

- Rules are version-controlled in [`firestore.rules`](../firestore.rules) (`allow read, write: if false;` on `match /{document=**}`).
- Publish via Firebase Console (**Firestore Database -> Rules**) or Firebase CLI:
  ```bash
  firebase deploy --only firestore:rules
  ```

---

## Post-Deploy Verification & Rollback

After Vercel finishes deploying `main`:
1. Visit `/` (MOTD dashboard), `/resume`, and `/blogs/om-namah-shivay` to confirm live Firestore content renders.
2. Confirm `/admin` redirects unauthenticated visitors to `/admin/login`.
3. Sign in at `/admin/login`, save a draft or profile edit, and confirm public routes revalidate without a redeploy.
4. **Rollback:** In Vercel -> **Deployments**, promote the previous green deployment to Production. If a credential ever leaks, rotate the GitHub PAT / Firebase key and set a fresh `ADMIN_SESSION_SECRET` to invalidate all active admin cookies immediately.
