# 159 Admin: users and pages

Status: done for this run, with the gaps listed under "Not verified".

## Goal
- Users (`/admin/users`): an admin approves new accounts, sets roles, and controls who can sign in. Achieving it: Yes, after the earlier redesign (commit e479007d).
- Pages (`/admin/pages`): an admin adds, edits and removes the pages in navigation and search. Achieving it: Partly. Before this run the add-tag button was hidden on desktop, and create, save and delete gave no confirmation.

## What was wrong
- Users: pending accounts had to be found in the list; the audit log call had no error guard, so one failure would break the whole page; a pending row's columns sat about 30px left of the other rows (its Approve button narrowed the grid).
- Pages: no "Add" button for tags on desktop (mouse users had to press Enter); two live regions announced "Loading pages"; no success message after create, save or delete.

## What changed (this run)
- `features/masteradmin/admin/components/PageForm.tsx`: the tag "Add" button shows at every width (44px on phones, 36px on desktop).
- `features/masteradmin/admin/components/PageAdminList.tsx`: the loading placeholder no longer has its own live region; `aria-busy` marks it.
- `features/masteradmin/admin/components/AdminContainer.tsx`: success toasts for "Created", "Saved" and "Deleted" (the users page already uses sonner).
- `app/(authenticated)/admin/users/page.tsx`: the audit log read is guarded; on failure the section shows a red alert, not "Nothing recorded yet."
- `features/auth/components/user-management.tsx`: the row action area has a fixed width on desktop so all rows line up.
- `test_setup/e2e/specs/admin-users.spec.ts`, `admin-pages.spec.ts`: admin account from `E2E_ADMIN_ACCOUNT` (defaults unchanged); user lookups match the exact name, so `qa159` no longer matches `qa159pending`.
- Kept from the earlier run (already committed): the pending-first order and waiting banner, 25-per-page list, grouped category headings, compact rows, confirmed delete, and the "Adopted design" comments.

## Verified
- Screenshots at 1366 and 390, light and dark: users list, waiting banner, pending row, phone dark; pages desktop dark, phone light, add dialog on both widths. No sideways overflow; no console errors.
- Spec (`--workers=1`, against 8120, `E2E_ADMIN_ACCOUNT=qa159`): 8 users tests and 6 pages tests pass. The users banner test ran with a fake pending account, which I then removed.
- `node:test`: `user-review.test.ts` 7 pass, `group-pages.test.ts` 5 pass.
- `tsc --noEmit`: no errors in these folders.

## Not verified
- Toast appearance on screen (only that the create, save and delete flows pass).
- Empty states with zero pages or users, and the error states (user list failure, audit failure, delete failure): checked by reading the code only.
- Keyboard focus rings, reduced motion, contrast measurements, and "Show more" on phone.
- The 2 remaining tsc errors are in generated `.next/dev/types/validator.ts` for `/agent-builder/qa-preview-157`, not in this app.

## Shared requests
1. QA tooling: the Playwright version in `test_setup` expects Chromium 1260, which is not installed; the cache has 1200. `/tmp/opencode/qa/shot.mjs` fails for everyone. Suggest installing the matching browser or letting the config take a browser path from an environment variable. My workaround is `/tmp/opencode/qa/work/qa159/`.
2. Specs: `e2e005a` and `e2e007a` are not in the QA data. Suggest seeding an admin account, or using `E2E_ADMIN_ACCOUNT` as I did.
3. `shot.mjs` ignores a failed sign-in wait, so a screenshot can show the login page with no warning.
4. `UserManagement` lives in `features/auth`, which login and register also use. Moving it to `features/masteradmin` would be cleaner; not done here.

## Open decisions for the owner
- Keep the tag "Add" button next to Enter (kept).
- Bulk approve for many waiting accounts (not built).
