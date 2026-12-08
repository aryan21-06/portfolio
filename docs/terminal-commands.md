# Terminal Commands & Shell State

## Design Contract
- **Pure command logic:** `src/lib/commands.ts` has zero React or Next.js imports and is unit-tested in `src/lib/commands.test.ts`.
- **Route = Output:** Navigation commands return `{ kind: "navigate", route }`, triggering `router.push(route)` once. `TerminalShell` renders `{children}` directly so Next.js streaming (`loading.tsx`) and RSC payloads never desync.
- **Transient transcript:** Only compact prior-command breadcrumbs and local command outputs (`help`, `pwd`, `ls` on `/`, `sudo make coffee`, `error`) live in client transcript state. Command input history (`↑`/`↓`) persists in `sessionStorage` (`portfolio:cmd-history`).

## Supported Commands
| Input | Behavior |
|---|---|
| `help`, `man` | Prints available commands locally |
| `clear` | Clears transient transcript entries |
| `pwd` | Prints virtual working directory (`~`, `~/projects`, etc.) |
| `home`, `cd`, `cd ~`, `cd /` | Navigates to `/` |
| `cd ..` | Navigates up one directory (or prints root hint at `/`) |
| `about`, `whoami` | Navigates to `/about` |
| `cd <section>`, `cd <section>/`, `cd <section> && ls`, `ls <section>` | Navigates to `/skills`, `/projects`, `/experience`, `/blogs` |
| `ls` | Lists root directories locally on `/`; returns to section index on detail pages |
| `cat projects/<slug>`, `cat blogs/<slug>`, `cd <sec> && cat <slug>` | Navigates to `/projects/<slug>` or `/blogs/<slug>` |
| `cat <slug>` | Context-aware: uses current section (`~/projects` or `~/blogs`), or checks `navIndex` at `~` |
| `resume`, `overview`, `cat skills/* experience/* projects/*` | Navigates to `/resume` |
| `admin` | Navigates to `/admin` |
| `sudo make coffee` | Local easter egg |

## Tab Autocomplete
`getCompletions(input, pathname, navIndex)` suggests matching command prefixes, section names, and published project/blog slugs from `navIndex` (passed from `src/app/(public)/layout.tsx`).
