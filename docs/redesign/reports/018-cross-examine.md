# 018 Cross-Examine (/think/cross-examine)

Status: done, with the unverified items listed below.

## Goal
Practise spotting a lie among three witnesses (Find the liar), and practise keeping a cover story straight under six questions (Be the liar). The person should reach a verdict quickly, see what they got right, and come back for the next case.

## What was wrong
- The accusation panel sat below three witness columns. On a phone it was about 1900px down, so the main action was far from the choices that feed it.
- There was no guide to a round. The empty state showed only setting, level and "New case".
- Setting and level had no visible captions.
- After a verdict there was no next action in the result; the user had to scroll to the top to start again.
- Progress was not visible: the finished-cases list did not say how many were cracked.
- Be the liar's empty state did not say what to do, and its verdict had no next action.

## What changed
- Find the liar: the accusation is now a sticky tray above the evidence (lie, proof, how sure). It shows three step chips, the current picks, the Accuse button, and a hint that names the next missing step. It stays on screen while the user reads the witnesses.
- Find the liar: a "How a round goes" section with a made-up example shows when no case is running.
- Find the liar: "Questions left: N of 6", and a clear message when none are left.
- Find the liar: the result panel shows a "Next case" button. The history summary now reads "Cracked N".
- Be the liar: a "How a round goes" section with an example story. A "Next case" button in the verdict. A character count on the cover story. The timer now reads "seconds left" and "Time is up. Your answer is sent as it is."
- Shared setting, level and "New case" bar (`components/shared.tsx`), with visible captions. The Accuse and mode behaviour is unchanged.
- New pure logic: `lib/tray.ts` (step and readiness rules) and `lib/score.ts` (result text and cracked count). The saved result text format is unchanged, so older sessions still count.
- Removed: nothing. All features still exist. The intro paragraphs are kept, because the e2e spec checks them.
- Adopted design comment added to `components/CrossExaminePage.tsx`.

## What I verified
- `npx tsc --noEmit -p .` in webui: 0 errors.
- `lib/tray.test.ts` (6 pass) and `lib/score.test.ts` (3 pass), with node:test through jiti. The existing case and types tests still pass.
- Playwright spec `think-cross-examine.spec.ts` against the QA server: 5 passed, 1 skipped. The skipped test is the first-run empty-session check, which was already skipped for this account before my change. I added one test for the new how-to and the hidden tray.
- Screenshots on QA account qa018 at 1366 and 390 wide, light and dark, for: empty Find, mid-case Find, revealed Find, Be the liar empty, mid-question, and verdict. No sideways overflow. No page errors.
- Scrolled screenshots confirm the tray sticks below the navbar at both widths (top 72px).
- Interaction run on the QA server: the tray hint moves lie, then proof, then "Ready". Accuse with a fake sealed case shows the plain message "This case can no longer be opened. Start a new one." and keeps the picks.

## What I did not verify
- AI case writing, questions, judging, and the normal Be the liar answer path. The QA server has dummy model keys, so only the error paths were run.
- Be the liar's question error path and "Try again" in the browser.
- Keyboard walk-through and focus-ring check by eye. Contrast was checked by eye only, not measured.
- Reduced motion: the only motion is the existing spinner, which already uses motion-safe.
- Lint was not run (not asked).
- Real user data was not touched. QA data for qa018 was set by fake fixtures and reset to empty at the end.

## Shared requests
- Session wrapper (`features/sessions/components/tool-sessions.tsx` and `session-list.tsx`): every visit opens on "Your interview sessions" before the game, so a returning user needs one extra click. A shared option to open the last session directly for picker tools would help this app. Not changed by me.

## Open decisions for the owner
- Be the liar keeps its 90-second timer per question, which auto-sends the answer when it runs out. Should an untimed mode be offered?
- The sticky tray takes about 30% of the phone height while a case is running. It could collapse to one line on phones, if you prefer more room for the witnesses.
