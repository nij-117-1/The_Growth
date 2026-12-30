# Task 160: Admin billing and settings

Routes: `webui/src/app/(authenticated)/admin/billing` and `admin/settings`.
Feature folder: `webui/src/features/admin-console` (only these two pages use it).

## Goal

Billing: an admin sees what billing state this workspace really has, and what to do next.
Settings: an admin sees what is live for everyone (announcement, shared AI key) before changing it.

## Was it achieving it?

Billing: Partly. Honest about "Not connected", and real seat counts. But it was a dead end. The only exit was one button, and the seat count did not lead anywhere, even when accounts waited for approval.

Settings: Mostly. The "Live now" strip and the side-by-side forms were already in place. On phones, the summary and the editors were far apart, with no way to jump to the editor.

## What was wrong

- Billing: no next step from the seat line, even with accounts waiting for approval.
- Billing: the seat line text was built inline in the page, so it could not be unit-tested.
- Settings: "Live now" lines did not link to the editors below them, which costs a long scroll on phones.

## What changed

- `admin-console/status.ts`: optional `action` (label and href) on status items. New pure `seatsStatus()` returns "Review N accounts waiting" linking to `/admin/users?status=pending` when approvals are pending. `modelUsageStatus()` now says "Add one to cover users without a key" when no key is set.
- `admin-console/status-list.tsx`: renders an action as a Link. It is 44px tall on phones, with a visible focus ring.
- `admin/billing/page.tsx`: seat line uses `seatsStatus()`. The footer "Open System Settings" stays as the single link (kept unique for the spec).
- `admin/settings/page.tsx`: "Edit announcement" and "Edit shared AI key" links in Live now. Anchors `#announcement-section` and `#shared-ai` with scroll margin.
- `status.test.ts`: 3 new tests (seat action, no action when clear or failed, model usage has no second link).
- Specs: `admin-billing.spec.ts` adds a conditional check of the pending link. `admin-settings.spec.ts` adds a Live now jump test.
- The "Adopted design" comments in both pages were already present from the crashed run and are kept. Those edits were committed earlier in `e479007d`, so this run's changes are uncommitted.

## Verified

- `status.test.ts`: 11 of 11 pass (`node:test` via jiti).
- `npx tsc --noEmit -p .` in `webui`: 0 errors project-wide.
- Screenshots at 1366 and 390, light and dark, for billing and settings. No sideways overflow, no console errors.
- Specs: the spec files sign in as `e2e004a` and `e2e006a`, which are not in `/tmp/opencode/qa/data` (only qa001 to qa100 exist). So I ran temporary copies signed in as `qa160` (admin). 9 of 9 passed. The temporary copies were deleted.

## Not verified

- Filled states: "Key saved" and AI save-error look on the settings page (no fake shared key was stored in QA data).
- Phone "Live now" jump scroll position under the sticky header, by eye (the test checks the target is in view on desktop only).
- Keyboard focus ring on the new links, by eye.
- Real data with many pending accounts (the seat link only checked for its text when the QA data has pending users).

## Notes

- The publish test in `admin-settings.spec.ts` publishes and then removes an announcement on the QA server. It cleans up after itself.
- `/tmp/opencode/qa/shot.mjs` cannot launch Chromium here (it expects build 1260; 1200 is installed). I used a copy at `/tmp/opencode/qa/work/qa160/shot160.mjs` that points to the installed binary and retries sign-in.

## Shared requests

- Fix `/tmp/opencode/qa/shot.mjs` to use the installed Chromium build (or accept an env var for the executable path).
- Add the `e2e004a`, `e2e006a` accounts to the QA data (or the specs use the seeded `qa` accounts), so the admin specs can run against port 8120.

## Open decisions for the owner

- The "When billing is connected" panel is a roadmap placeholder. Keep it until billing exists, or remove it?
- Payments shows a red dot for "Not connected". Should a missing payment provider be neutral grey instead?
