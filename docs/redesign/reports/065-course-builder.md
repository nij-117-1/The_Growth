# 065 Course Builder: /learn/course-builder

Goal: a learner builds a course one chapter at a time. The page should make the next step (write the next chapter, or skip it) obvious and close at hand, and show progress and failures where the learner is looking.

Goal met? Partly. The outline and chapters worked, but the main action sat at the bottom of a long stack of chapters, so after reading one the learner had to scroll past it.

## What was wrong
- "Write next chapter" and "Skip" were the last thing on the page, under every chapter written so far.
- A failed chapter write showed its error under the chapters, away from the button that caused it (seen in QA).
- The "what do you expect" box was always open, taking space from the chapter being read.
- The empty state gave only a sentence of instructions, with no example of what a course looks like.

## What changed
- New "Up next" block at the top of the result: chapter number and title, the write button, the skip button, and the error (if any) beside them.
- On desktop the block stays in view while the chapters scroll (sticky).
- On phones the block is the bottom bar (sticky, as before), now with the error in it.
- The note box is folded under "Add a note for this chapter (optional)"; it opens by itself when a note is already typed. The label and 1000-character count are unchanged.
- A visible line under the buttons says what is sent to the model (topic, level, style, outline, note). While writing, the line becomes a status message.
- Empty state: the same text, plus a sample outline for "Git rebasing", marked as a sample.
- Main component comment `// Adopted design (design-lab, 2026-12-30). ...` added.
- Spec: empty-state assertion added for the sample; the session-list heading check now expects level 1 (the shared session list renders its title as h1 since the foundation work; the old spec expected level 2).

Kept as they were: session picker and sessions, topic/level/style form, outline editing (rename, move, remove, add), read now, skip, Markdown copy and download, "Start new course" confirm.
Removed: nothing. Behaviour change: the note is collapsed by default (one tap to open).

## Verified
- TypeScript (`npx tsc --noEmit -p .` in webui): 0 errors.
- Playwright `learn-course-builder.spec.ts` on QA: 4 of 4 passed.
- Unit tests with the `@/` alias (see below): course-state 9 of 9, course-markdown 7 of 7, request-rules 8 of 8.
- Screenshots (QA account qa065, filled and empty data seeded in the QA data folder, then restored):
  - 1366 light and dark, filled: Up next at top, outline and chapters readable, no sideways overflow.
  - 390 light and dark, filled result: bottom bar, 44px buttons, no sideways overflow.
  - 1366 and 390 empty state: sample outline shows.
  - 1366 and 390 failed write (AI key missing in QA): error shown next to the write button.
- Console errors: none on any of these pages.

## Not verified
- The busy state (spinner on the write button, status line) was not seen on screen: QA has no model, so no chapter ever starts writing.
- Tablet widths between 768 and 1023 were not screenshotted.
- Keyboard walk-through and screen reader reading order were not tested by hand.
- Long real chapter text and a 12-chapter outline were not seen on screen.
- Plain `npx jiti` command: `request-rules.test.ts` fails with "Cannot find module '@/...'" (the `@/` alias is not resolved). With the alias set in code it passes. The other two test files pass with the plain command.
- The phone bar takes about a quarter of a 390x844 screen when open, with a note on the page. Shorter is possible if the owner wants more reading space.

## Shared requests
None. No shared file was edited.

## Open decision for the owner
- Should the phone "Up next" bar stay as tall as it is now, or be made shorter (note hidden behind a single icon)?
