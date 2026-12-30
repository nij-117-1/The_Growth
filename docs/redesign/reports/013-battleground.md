# 013 Battleground (/think/battleground)

## Goal
Practise deciding under pressure and leave knowing what to do differently next time.

## What was wrong (Partly achieved it)
- A dropdown form sat beside an empty result panel, and a new user had to pass a session list to reach it.
- During a battle the form kept a 380px column, and the reference panels were stacked in with the challenge and move box.
- What the review said to practise was never brought back into a later battle.

## What changed
- Own lobby: battleground cards with a short hook, a custom battleground field, difficulty buttons, one button to start. A first visit shows a made-up example round; later visits show average score, past battles and the thing to practise.
- Own battle screen: two-sided health "front line" with a score bar per round; verdict and challenge in the main column; briefing, opponent notes and history beside it.
- New "Call your shot": optionally rate a move (Shaky, Even odds, Strong) before committing. The verdict says whether you read it right, and the finished battle sums it up. It is not sent to the model.
- The first drill from a review is saved with that battle and shown during the next one.
- A page with only one session now opens it directly.
- AI label added to each round verdict. "Stop waiting" kept for moves and reviews.
- The phone move box no longer sticks to the bottom; it covered the challenge.
- The shared form-and-result shell (and its "View last result" phone paging) is no longer used here. No other feature was removed.
- Stored data: only optional fields added (`call`, `drill`), so old saves still load. No server or prompt changes.

## Verified
- Screenshots at 1366 and 390, light and dark: first visit, lobby with history, mid-battle, finished with review. No sideways overflow.
- Clicked through on phone: keyboard card choice, start failure, move failure with the text kept, replace confirm, back to battle with the draft kept. No target under 43px in the lobby or mid-battle.
- Spec updated, 5 of 5 pass. Type check and lint clean for the feature (one older lint warning in a test).
- New `lib/progress.test.ts` passes (5 of 5), as do the options, report, schema and request tests.

## Not verified
- A real AI round, review, or the drill being saved from a real review (dummy keys; success screens used faked stored data).
- `archive.test.ts` and `actions/index.test.ts` do not load under the plain jiti command (`@/` alias and `server-only`).
- Screen reader and measured contrast.
- One dev console warning ("state update on a component that hasn't mounted") appeared once on the finished screen and not in three reruns; cause unknown.

## Shared requests
- None required.

## Open decision
- Past battles and the drill are kept per session, as before. A record across all sessions would be more useful; it needs a server read of every session. Worth doing?
