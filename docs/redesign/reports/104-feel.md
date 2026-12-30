# 104 Feel (/personal/feel)

Status: done for this run (front page, check-in, patterns hint). Pause, stress and wait pages are other apps' work and were not changed by this run.

## Goal
Someone who is struggling reaches one useful step in one or two taps, and can see their own progress over time. The front page is the entry point for the calm tools, the check-in and the patterns view.

Does today's page achieve it? Partly. The page opened with one "Check in" button and a directory of 20 cards. It showed nothing of the person's own history, and the one-step path (feeling, strength, one action) existed only on the Today dashboard.

## What was wrong
- The front page had no first step: a button to a form, then a long list of cards.
- Nothing from the person's own saved data was shown on the front page.
- The check-in save button was disabled with no reason given.
- After saving a check-in, the only next step was the matched action; there was no link onward.
- The patterns empty state pointed to Today only, not to Feel.

## What changed
- Front page: the existing `HowNow` flow (feeling, strength, one two-minute action) is now first. It is reused unchanged; it is also on Today, so it was not edited.
- New "Your record" card (`YourRecord.tsx`, server-rendered): last check-in date and feeling, number saved, and the calm action that helped most often. Empty state gives a real example. Link to "What helps me".
- The "Check in" button became a "Write it down" link inside the flow. "Practise a conversation", the privacy line and the practice line are kept, grouped in one footer block.
- Check-in: the disabled save button has a visible reason (`aria-describedby`). After a save, "See what helps me" and "Back to Feel" appear below the status message.
- Patterns: the empty-state hint now says "on Feel or Today".
- New links use foreground underlined text, not the primary green (contrast, see below).
- Pure rule: `features/gym/feel/lib/record.ts`, with `record.test.ts` (3 cases, `node:test`, passing).
- Specs: `personal-feel.spec.ts` (hub tests updated to the new front door; two tests added for the record and the front-door flow). `personal-feel-patterns.spec.ts`: status locators scoped to the "Saved." or "Deleted." text, because the dev server's "Rendering..." indicator also has role status.
- Adopted design comments added to `page.tsx` (hub) and `CheckIn.tsx`.

## Verified
- Screenshots before and after at 1366 and 390, light and dark. No sideways overflow, no console errors.
- Filled states, by running the real flow in the qa104 account: feeling, strength, matched action shown; check-in saved; next steps shown; record shows last check-in and count. Both widths.
- `npx tsc --noEmit -p .` from webui: zero errors (whole project).
- `record.test.ts`: 3 of 3 pass.
- Feel specs (`personal-feel`, `personal-feel-check-in`, `personal-feel-patterns`, 18 tests): first run 12 passed, 6 failed. Three failures were the sign-in redirect to /login (the known flake in `support/session.ts`). Two were the `role=status` clash, now fixed in the spec. One more sign-in failure on rerun. After the fixes, 17 of 18 passed, and the one sign-in failure passed on its own rerun.

## Not verified
- Keyboard walk-through and screen reader (only the markup was checked).
- Reduced motion: no motion was added on these pages.
- The patterns page with real rating and note data on screen (only its empty and hint states were screenshotted).
- Contrast was checked by reading the token value (oklch 0.65, about 3:1 on white), not by a measurement tool.

## Not changed on purpose
- The rating chips on the patterns page wrap to a second row on 390px. Left as is.
- The breathing and stress pages: other apps (111 Pause and Reframe, 105 Stressed now) have uncommitted edits in `features/gym/feel`. Those files were not touched.

## Shared requests
None from this task. Note: `features/gym/feel` is shared between apps 105 and 111, which are changing files there now. Coordinate before touching `Breathing.tsx`, `StressNow.tsx`, `pause.ts` or the pause page.

## Open decisions for the owner
- Primary green (`--primary`) with white text, and green text links, are about 3:1 on white. That fails AA for small text. This affects the Save and Check-in buttons. The fix is a darker `--primary` in `globals.css`, which changes the brand colour, so it was not made here (same as the foundation report).
- The front door now has no separate "Check in" button; the check-in is reached by the "Write it down" link after a feeling is picked. Say if you want the button back.
