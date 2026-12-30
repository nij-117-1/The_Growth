# 131 Coach circle (/path/coach, /path/coach/view)

Status: done for the screen and the layout. The e2e run is not fully green (see Verified).

Goal: a learner lets one trusted person follow one path, comment and confirm steps, without giving up control or private data. A coach can see who is waiting for them and open the path they coach.

## What was wrong
- The page was form first. The invite form sat above everything, so people who already had coaches scrolled past it each visit.
- Invitations to coach someone sat in the side column, and on phones they came after the whole invite form.
- Each coach looked the same whatever their state. Progress (steps confirmed, new comments) was not shown anywhere.
- Idle "Stop coaching", "Decline" and "Delete" buttons had no border and read as plain text on desktop.
- The coach view had no summary of progress. Its comment box was at the bottom on phones and out of view on desktop.
- Result rows in the coach view had lost their disclosure triangle, so they looked like plain text.

## What changed
- Order: phones show Coaching (invitations and people you coach), My coaches, Invite, Report. Desktop puts the main list on the left and the actions on the right.
- Invite folds into one "Invite another coach" button once you already have a coach. With no coach yet the form stays open.
- Each active or waiting coach has a state badge, a progress bar ("N of M steps confirmed by …") and a "N new comments" badge (comments from the last 7 days). A comment list opens by default only when there are new comments.
- New pure helper `lib/progress.ts` derives those numbers from stored records. Nothing new is stored.
- Coach view: a progress line under the title, a "Write a comment" jump on phones, and the comment box stays in view on desktop.
- Result rows show their triangle again.
- Kept: every action, every access rule, every stored field, every message string the spec checks.

## Verified
- Type check: `npx tsc --noEmit -p .` in webui passes with no errors (whole project).
- Unit tests with node:test: `lib/progress.test.ts` (5 tests), `lib/rules.test.ts` (23), `lib/coach.test.ts` (9). All pass.
- Screenshots on QA (127.0.0.1:8120, account qa131), light and dark, 1366 and 390: filled state (invite folded), no-coach state, coach view. No sideways overflow, no console errors.
- Through the UI as qa131: invite (waiting state), confirm and unconfirm a step, send a comment. All three showed their success message and the comment was stored.
- Playwright (path-coach.spec.ts, path-coach-view.spec.ts, updated for the folded invite form): first run 10 of 11 passed. The one failure was sign-in and passed on rerun. Three later runs passed 7, 6 and 6 of 11. The failures were sign-in or navigation waits (the page stayed on /login, or a navigation was aborted), plus one invite status that did not appear within 10 seconds. The QA server was slow under load from other agents (server actions took 1 to 4 s). I did not find a cause in the coach code, but I did not prove it either.

## Not verified
- Keyboard walk-through and a screen reader pass.
- Real accounts, real data sizes (QA data is small: one path, 18 steps, 2 comments).
- Accepting an invitation from the coach side (I tested only the learner's and the coach's view via seeded records).
- Colour contrast of the primary green buttons (white text), see the open decision.

## QA data I created (fake, in /tmp/opencode/qa/data/user-data)
- qa131: a path, one waiting invite, one active coach with comments and one confirmed step.
- qa131-learner: a fake learner who coaches qa131 (scores and comments included).
- qa131-coach: created by the invite to a fake username.
- I removed the test comments I added while checking, so qa131-learner has its seeded comment only.

## Shared requests
None. I used the existing TwoTapButton `className` prop for borders and did not edit any shared component.

## Open decisions for the owner
- The "Invite coach" and "Accept" buttons use the brand green with white text. This is the same contrast question as report 001. Not changed here.
- The "Before you invite" consent list stays visible every time you invite (it is the consent text). Folding it would save space but could hide what the coach sees.
- The e2e spec's sign-in helper waits 20 seconds. Under today's load it sometimes times out; a longer wait or a retry belongs to the shared support code, which I did not edit.

## Re-run (paused)
- Specs path-coach.spec.ts and path-coach-view.spec.ts: 11 of 11 passed on QA (one run, workers=1). The specs use e2e233 and e2e234, which are not on QA, so temporary copies signed in as qa131 (copies deleted after the run). The spec files are unchanged.
- Not re-run: screenshots, keyboard, screen reader, contrast.
- Paused: no browser or Playwright run is in progress.
- Resume (partial): screenshots not captured. The resumed capture run was stopped before it finished, so no new images exist.
