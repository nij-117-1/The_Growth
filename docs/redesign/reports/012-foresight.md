# 012 Foresight (/think/foresight-trainer)

Goal: practise seeing consequences before they happen. Before this run: partly achieved. The app scored reasoning, but never checked what the person expected against what happened.

## What was wrong
- No forecast to compare with the outcome, so foresight itself was never practised or tracked.
- Asking the coach about a new draft hid what the last decision had caused.
- Long stack of cards: story and decision were far apart, and the coach added four more boxes.
- One extra step (session list) even with a single session. No worked example on the empty form.

## What changed
- Forecast loop: an optional "what happens next?" field. After a commit, your forecast sits beside the effects and you tick what you saw coming. Progress shows a "Seen coming" percentage. Unanswered scenes are not counted.
- Scene rail showing each scene, its coach score and your hits.
- Story beside the decision on desktop; coach under the story (under the decision on phones), in one card.
- Draft checks no longer clear the consequences.
- With one session the app opens straight into it.
- Three example situations, a three-step explainer, and progress beside the form on desktop.
- Data is additive only: draft.forecast, lastForecast, seen, and history foresaw. Old saves still load.
- The forecast is sent to the model with the reasoning, and both prompts weigh it in the foresight score. Ticks are never sent.
- Nothing removed. The "Committed scores" line in the coach is replaced by the rail.

## Verified
- TypeScript (no errors in this app) and eslint on the feature and route.
- Unit tests pass, including the new lib/forecast.test.ts. progress.test.ts and actions/index.test.ts need a jiti alias for "@" and server-only.
- e2e spec updated and run.
- Screenshots at 1366 and 390 of empty, setup, mid-scenario and finished states with fake data, some dark: no sideways overflow.
- In the browser: tick, forecast, model error keeps input, reload keeps forecast and tick.

## Not verified
- A real model reply (dummy keys), so the commit-to-next-scene and report writing flow with a forecast was not run.
- Screen reader, and a full contrast audit.

## Shared requests
- None required. Optional: FormActions adds a large sticky panel and padding that looks heavy inside a card.

## Open decision
- "Seen coming" is self-marked. The model could judge the forecast instead, at the cost of trusting it over the person.
