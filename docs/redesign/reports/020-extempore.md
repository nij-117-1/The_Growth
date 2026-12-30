# 020 Extempore (/communicate/extempore)

Goal: a person gets better at speaking on the spot. They get a topic, speak for a minute or two, hear themselves back, rate themselves, compare with an AI rating, and keep their stories. They need to see that they are improving.

Is today's page achieving it? Partly. It worked end to end, but before the first word was spoken the person made four choices (source, time, thinking time, start). The progress was a plain list with no summary. The empty takes panel was one sentence of text. On a phone the takes list sat below a long form.

## What changed
- Header: the hand-made h1 is now the shared `PageHeader` with a mic icon. The heading is still "Extempore".
- Setup: time and thinking time are in one native `<details>` that shows the current choice ("2 min to speak · 30 s to think", with Change or Done). Still one tap to open, and every option is still in the DOM.
- Progress: a new `lib/progress.ts` (pure) gives the averages of the latest 5 takes that have both a self-rating and an AI rating. The takes panel shows "Last 3 rated takes: you 3.6, AI 3.6 out of 5 on average." Earlier rehearsals are never counted. With no rated takes it says how to get averages.
- Empty state: the shared `EmptyState` with three tappable real example topics. Tapping one fills the topic (source "own") and opens the topic step. Nothing is sent to a model.
- Bug fixed: deleting the story being practised left its topic on the Speak step. `Extempore.tsx` now clears it and returns to the topic step (reuses the existing reset counter).
- Adopted-design comment added at the top of `Extempore.tsx`.
- Unchanged: all features, labels the spec relies on, the stories tab, storage keys and formats, AI prompts and schemas, the AI disclosure text.
- Removed or merged: nothing removed.

## Verified
- `progress.test.ts`: 6 of 6 pass (node:test). `rating`, `take`, `topic` tests also pass.
- `tsc --noEmit`: 0 errors in the whole project at the last run.
- Playwright, `communicate-extempore`, `practice-story-bank` and `practice-speech-rehearsal` specs (QA server, `--workers=1`): 17 of 17 pass after the fix. The new spec was not edited.
- Screenshots as qa020 at 1366 and 390, light and dark: no sideways overflow, no console errors. Covered: empty state, filled Practise with progress line, a rated take with AI rating (desktop and phone), My stories (desktop and phone, dark).
- Filled data was seeded in the browser (fake takes and AI ratings, faked as stored results). No model was called.

## Not verified
- Real recording, real transcription and a real AI rating (QA has dummy model keys; the success state is seeded, not produced).
- Keyboard walk-through and screen reader. Focus rings were added to the new controls but not tested with a keyboard.
- Reduced motion (the only motion is the existing progress bar, which already respects it).
- Contrast of text on the primary green (the open decision from 001 still applies).
- The dev-only Next.js badge overlaps the phone's "1 min" chip in screenshots. This is dev tooling, not the app.

## Shared requests
None. `PageHeader`, `EmptyState` and the existing shared pieces were used as they are.

## Open decisions for the owner
- Progress is averages only. A small trend line over more takes would show growth better; that needs a choice of chart and window.
- Example topics are fixed text. They could come from the AI (costs a model call) or from the user's own stories.
- QA data: the qa020 story bank holds one fake story, "QA card machine morning". The seeded takes live in the browser only and were not written to the QA data folder.
