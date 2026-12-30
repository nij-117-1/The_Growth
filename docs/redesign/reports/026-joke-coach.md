# 026 Joke Coach

Route: /communicate/joke-coach. Tabs: Work on a joke, Practice, Saved.

Goal: help a person make one joke land (a score, what to fix, a stronger version), practise telling it, and keep the good ones. Someone should see that their joke is getting better, and each result should lead to a next step.

Is it achieving it: Partly. The three tabs and the one-box review work and are clear. But the empty review was one sentence in a card, nothing showed progress across versions, Practice showed no trend, and a saved joke could only go back to Work on a joke, not into Practice.

## What changed
- Idea chosen: "the joke ladder". Each version of a joke keeps its score, so the person sees the climb (4.6 → 6.2 → 7.4), and each version still leads to the next action.
- New pure helper `lib/trail.ts` (`nextTrail`, `trailOf`, `scoreChain`) with `lib/trail.test.ts`.
- `WorkshopResult` gained an optional `history`. Older saved results still load; they show the one earlier version as before.
- Work tab: the review card shows "Score by version" once there are two or more versions, in place of "Last version". Re-reviewing the same text replaces its score. The trail keeps the last 8 versions.
- Work tab empty state: a three-step guide with a real example, using the shared `EmptyState`. The "Try an example" button is unchanged.
- Practice tab: "Scores so far" once there are two attempts.
- Saved tab: new "Practice telling it" button (44px on phones) that opens the joke in Practice. `SavedJokes` gained an `onPractise` prop.
- `JokeCoachPage.tsx`: "Adopted design" comment at the top, and the new prop is passed.
- Spec: one assertion added for the empty-state guide.
- Nothing removed or merged. All existing features are kept.

## Verified
- `npx tsc --noEmit -p .` in webui: 0 errors.
- `lib/trail.test.ts`: 7 of 7 pass. Existing `review.test.ts` (8), `saved-rules.test.ts` (4), `choice-labels.test.ts` (5), `types/schemas.test.ts` (10) pass.
- Playwright `communicate-joke-coach.spec.ts` on 8120: 6 of 6 pass.
- Screenshots on qa026 at 1366 and 390, light and dark: empty and filled states for each tab, no sideways overflow, no console errors.
- Handoff: Saved "Practice telling it" puts the rewritten joke into Practice's joke box (checked at 390 wide).

## Not verified
- No model runs in QA. The real review, draft, drill, feedback, error and "Stop waiting" states were not exercised. The filled states use fake stored data.
- No keyboard walk-through or screen reader pass. Focus rings and contrast come from the existing components, checked by reading only.
- Dark mode was checked on the filled Work and Practice tabs, not the empty states or Saved.
- `lib/saved-db.test.ts` fails under plain jiti with "Cannot find module '@/lib/data-dir'". That file was not changed in this run.
- QA data side effects: I gave qa026 a master subject "QA Comedy", fake saved jokes, and fake workshop and practice drafts, all in `/tmp/opencode/qa/data`. Scripts are in `/tmp/opencode/qa/work/qa026/`.

## Shared requests
None.

## Open decision for the owner
None specific to this app. The primary button contrast question in 001-foundation still applies.
