# 011 Observation Trainer (/think/observation-trainer)

## Goal
Sharpen how closely someone looks: observe a picture, report it, learn what they missed. Before: partly achieved.

## What was wrong
- A blank notes box gave no method for looking.
- Missed details were simply listed, so there was no second attempt at seeing them.
- Scores were a line of numbers; nothing showed what kind of detail the person keeps missing.
- Five scenario buttons and a text field sat in front of the notes; phones reordered them with CSS and they landed under the submit button.

## What changed
- Scan lenses: six buttons (people, things, words and signs, light and colour, positions, odd or missing) start a note line and tick once written. A note and lens count sits under the box.
- Second look: each missed detail is covered behind a clue (kind and priority). Reveal one or all, then mark "I see it now" or "I can't find it". Marks are saved.
- Blind spots: kinds missed in two or more rounds, with "Focus next round on this". Kept per session, last 10 rounds.
- Small score bars beside the recent scores.
- Scenario, focus, kind of image and the reveal checkbox are one folded "Training for" row.
- Empty state: an example of a weak and a strong report.
- Coach chat: "Give me a hint" and "Show what I missed" buttons; they are not scored as observations.
- Fixed: coach replies would have been refused after about 30 exchanges (request limit); history is now trimmed.
- Nothing removed. Stored result gains optional `missed_rounds` and `second_look`; old drafts still load.

## Verified (QA account qa011)
- `think-observation-trainer.spec.ts`, two new tests: 10 of 10 pass.
- Node tests: new `training.test.ts` and six existing files pass. The existing ones need a jiti alias for `@` to run.
- Type check and eslint on the feature: no errors.
- Scoring and coach chat end to end against a local fake model (model profile "qa mock", still saved on qa011; its server is stopped).
- Screenshots at 1366 and 390, light and dark. No sideways overflow or console errors. AI error state at both widths.

## Not verified
- A real model's output (categories may be worded differently each time, which would weaken blind spots).
- Random scene and web search were not changed or re-run.
- Screen reader, real phone keyboard, voice dictation into the notes box.
- Coach chat is still lost on reload (as before).

## Shared requests
None.

## Open decision
Blind spots group by the model's free-text category. A fixed list in the reveal schema would make them steadier.
