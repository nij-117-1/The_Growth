# 057 Rhythm trainer: /create/studio/rhythm-trainer

Goal: hear a one-bar rhythm, tap it back, and see what to fix so the score improves over time. Users are practising by ear, usually alone, on a laptop or a phone.

Achieving it: Partly. The sound loop and scoring work, and the page saves each try. But the result was one line of text, so nobody could see which claps they missed or came in late on. The next step was not offered, and the recent history was a single sentence at the bottom.

## What was wrong
- After a try, the grid showed nothing about the claps. Only a sentence said "3 on time, 1 missed".
- No "what next" after a good score. The person had to find Level and press New rhythm themselves.
- Progress was one line of text, with an empty state that did not show an example.
- The round's steps (Listen, Tap it back, tap the pad) were only explained in small print under the pad.

## What changed
- Three-step strip above the grid (Listen, Tap it back, See your score). The current step is marked with aria-current.
- After a try, the grid marks every clap: check for on time, arrow for early or late, cross for missed, plus for an extra tap. A key sits under the grid. The symbols carry the meaning, not colour alone. "Missed: 3, 4." is written out.
- Score shown large, with the text summary kept in the status line for screen readers.
- Next actions: "Tap it back again", "New rhythm", and "Move up to Medium" (or Hard) when the score is 85 or more. It is a suggestion, not a gate.
- Recent tries: up to seven bars for the current level, with the existing weekly sentence. Empty state gives a real example (3 of 4 claps on time = 75).
- New pure logic in `lib/rhythm-feedback.ts`: `slotMarks`, `recentScores`, `suggestNext`. `lib/rhythm.ts` gained `matchTaps`; `scoreTaps` returns the same values as before (existing tests unchanged and passing).
- Unchanged: sounds, levels, speeds, scoring, saved result format and activity names, Listen, Tap pad, Space key, the Show/Hide pattern toggle, and the Easy/Hard starting rules.
- Status line now says "hit" rather than "on time". The grid's "on time" means within half the hit window, so the two agree.
- Adopted design comment added at the top of `RhythmTrainer.tsx`.

## Verified
- `tsc --noEmit` for the whole webui: no errors.
- Unit tests: `rhythm.test.ts` (4), new `rhythm-feedback.test.ts` (7), and the two app-folder tests `rhythm-trainer.test.ts` (4) and `rhythm-trainer-rules.test.ts` (10). All pass. The two app-folder tests use the `@/` alias, so they need an alias-aware jiti call; I used a small runner outside the repo (`/tmp/opencode/jiti-run.cjs`).
- Playwright, spec `create-studio-rhythm-trainer` on the QA server (e2e081 account): first full run 6 of 8, the two failures were the dev indicator's `role="status"` clashing with the page's status line (spec now scopes to the Rhythm section). Second full run 7 of 8: "Listen plays" hit a page reload mid-test; it passed on its own rerun. A full run with no failures is not yet recorded.
- Real rounds on qa057: all claps on time (score 94 and 99 on desktop and phone); two claps tapped with one stray (score 33, two missed, one extra shown on the grid). Move up to Medium selects Medium and hides the pattern until the next try.
- Screenshots at 1366 and 390, light and dark, empty and filled: no sideways scrolling, no console errors. Viewed each.
- Touch targets: buttons are h-11 (44px); level and speed chips are min-h-11.

## Not verified
- Screen reader walk-through and keyboard-only run (Space and arrow keys on the choices were not tested by hand).
- Contrast was checked by eye, not measured. The step strip now uses primary tint with normal text.
- Real audio timing on hardware (QA only checks the logic and the screen). Wireless headphone delay is still only a tip.
- Medium and Hard grids were not screenshotted with results.

## Shared requests
- None needed. Notes for others: the Next.js dev indicator is `role="status"`. On a dev server it can break `getByRole("status")` in specs while it is rebuilding. Scoping by region fixed it for this spec.

## Open decision for the owner
- The on-time zone is half the hit window (about 90 ms at this tempo). That is a judgement call; a stricter zone would show more "early" and "late" marks and fewer "on time" ones.
- The "Move up" threshold of 85 is my choice and is not tested with real users.
