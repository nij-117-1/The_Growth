# 048 Gym exercise player (/gym/x/[id])

Status: done, with the AI-feedback result state not seen on screen (no model in QA).

## Scope
- The route serves 102 catalogue ids. Of these, 50 are the ones APP_LISTER lists as "Exercises" or "Studio exercises" (Create 4, Think 2, Feel 12, Studio 32).
- The other 50 are the five "common tools" in each of the ten studios (Learn, Drill, Master, Project, Feedback). The studio hub links them, and the same player renders them, so they changed too. APP_LISTER lists them as "Common tools", not as Studio exercises. Say if you want them out of this run.
- `create-idea-gym` and `create-mixer` are in the catalogue but are used through their own pages. They are not affected.
- I redesigned the shared player (`ExerciseRunner`), not the individual exercises.

## Goal
Someone picks one short practice task, writes an attempt, gets honest feedback (or saves it), and can see that they are improving.
Today: partly achieved. The task and input are clear, but the page does not show that saving worked, loses typed text, and does not say what to do after feedback.

## What was wrong
- "Saved." was `sr-only` unless a request was pending, so a sighted person never saw confirmation.
- "Another task" and "New AI task" cleared the typed attempt with no warning.
- The primary button moved: "Get AI feedback" was first for most exercises and "Save only" first for private ones, so the same button changed place and meaning.
- After feedback the only next step was a sentence telling the person to edit and resend.
- The "what to try next" from the last feedback was never shown again, so progress was not carried forward.
- Empty history was one plain sentence with no example.

## What changed
- Buttons keep fixed positions: Save only, then Get AI feedback. Only the emphasis changes for private exercises.
- "Saved." is visible with a check mark after a save, and hides again once the text is edited.
- Focus callout: "Last time on this task, try: …" from the newest feedback on the same task. Shown only when no feedback is on screen. Other tasks' feedback is never shown.
- After feedback: "Try again" moves focus to the attempt box.
- Switching task keeps the typed attempt and shows a note with "Keep it" and "Clear attempt". Clearing takes two taps.
- History shows a count ("3 saved · 2 with AI feedback"). The empty state keeps the original sentence and adds a labelled example of feedback.
- Pure rules are in `features/gym/lib/progress.ts` (`focusForTask`, `progressSummary`, `isUnchangedSince`) with `progress.test.ts`.
- History moved to `features/gym/components/AttemptHistory.tsx`.
- Stored data is unchanged. Attempts still use the `gym.attempts` format, and the localStorage draft keys are the same.
- Adopted-design comment added at the top of `ExerciseRunner.tsx`.

## Ideas considered (inventor)
- Sharp: fixed action order and visible "Saved." (built).
- New way: carry last feedback's next step into the next try (built, the focus callout).
- Moonshot, not built: the coach asks one question first, then gives feedback. It needs a new model flow, so it is untried.

## Verified
- `progress.test.ts`: 7 tests pass (`node -e "require('jiti')(process.cwd())(...)"`).
- `npx tsc --noEmit -p .` from `webui/`: no errors.
- Screenshots (QA, qa048) at 1366 and 390, light and dark: empty, filled (fake saved attempts seeded in the QA data folder), create-journal (private), studio-making-cooking. No sideways overflow, no console errors.
- Scripted flow at both widths, light and dark: Save only shows "Saved."; Another task keeps the text and shows the note; Clear needs two taps; the fake entry was then deleted. Stored data was reset to the seed.
- Existing spec group `gym-x-*.spec.ts` (50 files) run with `E2E_BASE_URL=http://127.0.0.1:8120 npx playwright test e2e/specs/gym-x-*.spec.ts --workers=1`: see result below.
- New spec `e2e/specs/gym-player.spec.ts` (3 tests: visible Saved, kept text and two-tap clear, button order). Run result below.

## Not verified
- The AI feedback result (Feedback card, "Try again", feedback on the focus line) was not seen on screen: QA has dummy model keys, so AI calls fail. The markup follows the old card, but it is unseen.
- Photo upload path, keyboard walk-through, screen reader, and contrast of the new green focus callout (not measured).
- Phone focus ring and the notice wrapping on very narrow widths were checked on one screenshot only.

## Shared requests
None. No shared file was edited.

## Open decisions for the owner
- Whether the 50 common tools should stay in this player's scope (they are changed here).
- The dev overlay covers the bottom buttons on phone screenshots. That is development only, not a bug in production.
