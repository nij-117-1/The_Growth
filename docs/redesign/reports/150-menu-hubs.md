# 150 Menu hubs: /practice, /tools, /utilities, /general, /personal

Goal: a person finds the app they need in a hub quickly, on desktop and phone, and can return to what they used last.

## Was it achieving that? Partly
- Practice had search, group chips and "Pick up again". The other four hubs had only headings and tiles.
- Tools and Utilities had a jump bar and no search. Personal has 32 apps with no search and no way back to recent apps.
- Phone tiles hid the description, so many apps (for example Notes, Tasks, Budget) looked alike.
- Tools and Utilities repeated their counts and group names in two places.

## What changed
- New shared hub, `features/menu-hubs/`: `MenuHub` (client) gives all five hubs the same search, group filter (chips), and "Pick up again" row. The recent list is stored in localStorage under `menu-hubs.recent.v1`, holds the last three app paths, and is shared across hubs.
- Apps are list rows: icon, title, description (one line on phones, two on desktop), chevron. Touch height 64px. Empty search shows a plain message and "Show all".
- Each hub has a `PageHeader` (same as other apps). Personal and General use `CategoryHub`, which keeps "Back to Overview" and adds an empty state with a link to Overview when a category has no apps.
- Tools and Utilities jump bar replaced by the group chips. "Open tool" text removed from cards.
- `PracticePicker.tsx` is now a thin wrapper over `MenuHub` and keeps Practice's keyword list. Its old recent key (`practice.recent.v1`) is no longer read.
- Pure logic in `lib/hub-items.ts`, tested in `lib/hub-items.test.ts` (14 tests, pass via jiti).
- Specs updated: practice, tools, utilities, general, personal.

## Verified
- `npx tsc --noEmit -p .`: no source errors. The only errors are in `.next/` generated validator types, which reference `tools/brain-dump` pages (another agent's work).
- Screenshots (qa150) at 1366 and 390, light and dark: no sideways page overflow on all five hubs.
- Search: a match narrows the list; no match shows the empty state; "Show all" clears it.
- "Pick up again" appears after opening an app from a hub at both widths.
- Playwright (five hub specs, two runs): 23 of 26 passed on the second run. The three failures were sign-in redirects to /login on the loaded QA server, not assertion failures. The first run's failures were the same kind plus two spec selector errors, which I fixed.

## Not verified
- Final screenshots after the last placeholder edit. The QA session expired during re-capture, so those screenshots show /login.
- The three sign-in failures above, and a clean run of them.
- Keyboard walk-through and screen reader.
- Phone reading of Personal's 32-row list beyond the screenshot.

## Known limits
- "Pick up again" records only apps opened from a hub. Opening from the sidebar does not record.
- On phones the group chips scroll inside their row (same pattern as Practice). The page itself does not scroll sideways.
- Personal on a phone is a long single column of rows. Search is the shortcut; I did not add collapsible groups.
- Recent app paths are stored per browser, not per user. Only paths are stored, and a hub shows only its own apps.

## Shared requests
- None. I did not edit shared components. `ToolsDirectory`, `ToolsCardGrid`, `ToolsJumpBar` and `CategoryDashboard` are still used by other pages and are untouched.

## Open decision for the owner
- Practice tool icons used per-tool accent gradients. The hubs now use one theme-token badge for every app. Restore the gradients if the colour variety is wanted.

## Re-run (paused)
- Specs practice, tools, utilities, general and personal: 26 of 26 passed on QA. Five specs use e2e accounts that are not on QA, so temporary copies signed in as qa150 (copies deleted after the run).
- Light captures at 1366 and 390 for practice, utilities, general and personal: no sideways overflow, no console errors. Tools at 390 failed sign-in three times, so its phone image is the login page. Not verified.
- Dark mode: not captured.
- Shared request (login form): sign-ins fail under load and redirect to /login?username=...&password=... The password in the URL is a security issue. Not changed here.
- Paused: resume with the tools phone capture and the dark captures.
- Resume (partial): tools phone capture and all dark captures not taken; the resumed run was stopped before it finished.
