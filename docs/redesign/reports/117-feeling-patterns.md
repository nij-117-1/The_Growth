# 117 Feeling patterns (/personal/feel/patterns)

## Goal
Show the person what helps them, what their check-ins keep showing, and let them note what they noticed and rate the month. Someone who opens it should leave knowing one thing to do next.

Achieves it: Partly. Before, the page opened on a plain heading and three panels. The empty state said "Nothing yet" with no next step. Progress to patterns was a sentence, not something to see. The monthly rating was five rows of chips that wrapped to two lines each, and it was open by default. Helpful skills were a text list with no visual weight.

## What was wrong
- No single first line, so the page did not say what to do next.
- Progress to patterns (x of 10 check-ins) was only text.
- Rating chips wrapped; each item took about three lines on desktop and five on a phone.
- The "Nothing yet" empty state had no example action.
- Closed "Rate this month" had no disclosure cue.
- Skills were shown as "better 2 of 2", which read as proof after only two tries.

## What changed
- Summary card at the top: one lead line and a "Check in now" link. It names the strongest skill that has been tried at least 3 times and helped at least once. Otherwise it shows progress to patterns with a bar, or says patterns are ready. Logic is in `lib/patterns-view.ts`.
- "What usually helps you": each skill has a bar for how often it helped. Empty state uses the shared `EmptyState` with an example and a link to Feel.
- "Check-in patterns": a progress bar and "Check in N more times" until there are 10 check-ins. Strength line adds "Lower / Higher / About the same than the 4 weeks before" (a plain statement, no judgement).
- Monthly rating: each item is a 3-column grid on phones and 5 on desktop, 44px cells. Hint "Answer all five to save." shows while the button is disabled. Closed summary has a chevron that rotates when open.
- Page header uses the shared `PageHeader` (same title and description text).
- Adopted-design comment added at the top of `Patterns.tsx`.
- Kept: every heading, label, button name and sentence the existing spec checks; the one-line copy change "Feel or Today" that was already in the file; Save, Delete and rating behaviour; the server actions and data format. Nothing removed.
- Not changed: `loading.tsx`, `page.tsx`, `calm.ts`, `Chip`, `Remove`, `BackToFeel`, `SafetyNote` (shared or used by other apps).

## Verified
- Unit tests: `lib/patterns-view.test.ts`, 6 pass (`node -e "require('jiti')(process.cwd())(...)"`).
- Type check: `npx tsc --noEmit -p .` from `webui/` has 0 errors.
- Playwright `personal-feel-patterns.spec.ts` on the QA server: 6 of 6 pass. One new test added for the summary; one assertion added for the rating hint.
- Screenshots (qa117): empty and filled states, 1366 and 390 wide, light and dark. No sideways scrolling, no console errors.
- Filled state seeded in qa117 only (16 check-ins, 8 calm moments, 1 note, 1 rating): lead, bars, strength change and rating summary all shown correctly.

## Not verified
- Error state: no failing save was forced on QA.
- Two or more monthly ratings ("first time" comparison) were not seeded.
- Screen reader and a full keyboard walk-through (checked by reading the markup only).
- Contrast of the progress bars and muted text was not measured.
- Real user data; only the QA account was used.
- `loading.tsx` still shows the old skeleton.

## Shared requests
None.

## Open decisions for the owner
- The lead needs 3 tries before a skill can be called "strongest". Two tries is too little to claim a pattern. This is a constant in `lib/patterns-view.ts` (`LEAD_MIN_TRIES`).
- "Check in now" is the single next action in every state. It could instead send the person to the skill they found helpful.
- QA account qa117 keeps the seeded fake data. `seed.cjs` in `/tmp/opencode/qa/work/qa117` clears it with `node seed.cjs empty`.
