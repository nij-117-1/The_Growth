# 049 Idea Gym (/create/idea-gym)

Goal: someone stuck for ideas lists many quickly, picks the best, improves it, and keeps it. They should see how their past rounds went, and reach the next step with few taps.

## Was partly achieving it
- Setup asked for a question, a timer and Start before any idea appeared.
- No history on the page. Past rounds were only in "See saved work".
- The empty list hint was plain text with no way to act on the example.
- The optional "how many kinds" count sat on the pick step as if it were required.
- The AI question button had no named loading step, and errors had no retry.

## What changed
- Setup: question, timer and one Start share a row. Start is the only primary action.
- New "Your past rounds" panel (beside setup on desktop, below Start on phones): up to five saved rounds with idea count, best idea and date, plus "Use this question again". Empty state offers an example question. A failed read shows an error and does not block a new round.
- The panel reloads after a save (`router.refresh`), so a saved round appears without a page reload.
- Empty list: "Use this example" fills the box. It does not add an idea.
- AI question: a named loading step while it works; an error with "Try again"; the current question is kept.
- Pick step: the kinds count moved under "More details (optional)". It is still saved.
- New files: `create/lib/history.ts` (pure summary, with `history.test.ts`, 6 tests), `create/components/RoundHistory.tsx`. `page.tsx` is now a server component that reads the user's attempts through `validateIdentity()` and `readAttempts()`.
- Spec `create-idea-gym.spec.ts`: two tests added; "Another question" waits for network idle before clicking.
- Removed or merged: nothing removed. The kinds field moved, not removed.
- Adopted design comment added above `IdeaGym`.

## Verified
- `npx tsc --noEmit -p .` from `webui/`: 0 errors in the whole project.
- `history.test.ts`: 6 of 6 pass.
- Playwright `create-idea-gym.spec.ts` on QA: 8 of 8 pass.
- QA account qa049, light and dark, 1366 and 390: start, empty example, add, pick, save, start a new round (saved round appears in history). No sideways overflow, no console errors, the question is kept after a failed AI call.
- Screenshots looked at: light setup (desktop and phone), list (desktop), empty list (phone), history (desktop), AI loading (phone), pick in dark (phone).

## Not verified
- AI error message on screen: the AI call did not return within 90 s in QA, so only the code path was read.
- Dark mode for setup, history and empty list at desktop width, looked at after the last edits: not checked.
- Tablet width, keyboard walk-through, screen reader, contrast (not measured).
- Filled states use fake data in qa049 (three rounds of the same question) and e2e061 (from spec runs).
- Before hydration, the buttons show but do not respond. A click in that window was lost once in a test. Pre-existing for the page; not fixed.

## Shared requests
- `features/gym/lib/store.ts`: `readAttempts` does not apply master-subject scoping (`inMasterSubjectScope`). `gym/work` and the existing Create save path don't either. Scoping is needed across the gym store; not changed here.

## Open decisions for the owner
- Scope the Idea Gym history to the active master subject, or keep it per user like `gym/work`?
- White text on the primary green is still below 4.5:1 (unchanged from 001). Decide the brand colour.
- Idea Mixer (050) and the shared Create files (`CreateHub`, `Tries`) were not touched.
