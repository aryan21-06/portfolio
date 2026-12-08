## Summary
- What changed and why?

## Verification
- [ ] `bun test`
- [ ] `bunx tsc --noEmit`
- [ ] `bun run lint`
- [ ] `bun run build`

## Checklist
- [ ] No `.env*` files, passwords, or `firebase-adminsdk.json` included
- [ ] All admin routes verify `getAdminSession()` + `verifySameOrigin()`
- [ ] Relevant docs in `docs/` updated if routes, schemas, or commands changed
