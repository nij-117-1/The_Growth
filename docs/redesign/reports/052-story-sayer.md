# 052 Story Sayer (/create/story-sayer and /create/story-sayer/[id])

## Goal
A learner lands on the list to continue a story or recall one that is due. The story page is for learning it and then recalling it. Today's list achieved this only partly: the start form came first even for people who already had stories, and the review action was hidden in a tab.

## What was wrong
- Returning users met "Start a story" before their own stories.
- A due story had only a small badge. Nothing on the list led to recall.
- The story header showed no review state, and "Recall" was a tab among four.
- The start form gave no example topics beyond the empty-state sentence.

## What changed
- List: shared PageHeader. A "Due for review" card (up to three, most overdue first) with a "Recall now" link that opens the Recall tab.
- List: story cards show chapter count and review timing ("Recall it today" or "Next review in N days").
- List: when stories exist, the start form folds into "Start a new story". With no stories it stays open. The empty state uses the shared EmptyState.
- Start form: four example topic chips that fill the topic field.
- Story page: header shows "Review due" with "Recall now", or "Next review in …". The button switches to the Recall tab.
- Story page: `?tab=story|crux|dots|recall` opens that tab. Unknown values open the story.
- New pure logic in `lib/threads.ts`: `dueThreads`, `parseThreadTab`. Tests in `lib/threads-review.test.ts`.
- Adopted-design comments added to the list page and ThreadView.
- Kept: all features (start, add topic, rewrite, remove, delete, crux, connections, recall grading, export, copy), stored data format (no new fields), owner scoping, AI labels.

## Verified
- Type check: zero errors across the repo after the final edits.
- Screenshots at 1366 and 390, light and dark: list with due and stories, empty list, story page, Recall tab. No sideways overflow, no console errors.
- Clicks (Playwright, QA account): "Recall now" on the list opens `?tab=recall` (phone target 44px, desktop 36px, desktop is not a touch screen). Chip fills the topic. "Recall now" on the story page switches the tab.
- Error state: a model failure shows the plain message in `role="alert"`, and the typed topic is kept.
- Loading state: "Writing chapter 1…" with the input kept (screenshot).
- Unit tests: threads.test.ts 7 of 7, threads-review.test.ts 4 of 4.
- Specs `create-story-sayer.spec.ts` and `create-story-sayer-id.spec.ts`: 7 of 7 pass. One sign-in failure on the first run, passed on rerun (the sign-in flake in 001).

## Not verified
- Real model output. The QA server has no model, so the filled screens use two seeded stories in the QA data folder.
- Add topic, rewrite, remove, grading and delete were not clicked. They write data and need the model. Their code was not changed.
- Keyboard walk-through and screen reader.
- A full list (100 stories) or long chapter text.
- No spec was added. No e2e account has a master subject and stories, so the new flows are covered by the unit tests and the QA clicks above.
- The phone sticky "Add a topic" bar still covers part of the story while reading. That is existing behaviour, not changed.

## Shared requests
None.

## Open decisions for the owner
- Due Story Sayer reviews could also appear on Today or the Learn hub. That is shared code, so it was not done here.
- Not changed: the PROGRESS.md status for 052. Mark it when you accept this.
