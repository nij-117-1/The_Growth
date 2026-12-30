# 025 Executive EQ (/communicate/executive-eq)

Goal: a person practises saying a hard thing tactfully in a simulated senior meeting, checks the reply with a private coach, revises it, says it, and sees whether they are improving. Used by people preparing for real conversations, usually on a laptop, sometimes on a phone.

Achieves it: Partly. The loop works (ask coach, edit the stronger line, say it). But the progress they make is hidden in a collapsed panel at the bottom right, and the coach panel is a blank box until the first review.

## What was wrong
- Grades and the trend sat in a collapsed "Progress" disclosure below the coach panel; nothing showed how they were doing during a meeting.
- The coach panel's empty state was one sentence, with no example of what a review looks like.
- The coach's loading and error were ad-hoc paragraphs, not the shared state blocks.
- Cards kept their default top and bottom padding, leaving an empty band above "Conversation" and "Coach (AI)".
- On phones and desktop the "Keep my results" toggle was wider than the setup form it belongs to.

## What changed
- Meeting header: a "Your coach grades" strip (last 10 grades, oldest first) under the title, on both widths. Hidden until the first review.
- New `components/results/GradeTrail.tsx`: the grade chips, shared by the header strip and the progress panel (same markup, same screen-reader text).
- Coach empty state: a fixed example review, labelled "Example of a review (not AI output)".
- Coach loading and error now use `LoadingState` and `ErrorState` from `features/common/components/states.tsx`. Error keeps `role="alert"`, the loading keeps `role="status"`.
- `Card` in the board and the coach panel uses `gap-0 py-0`.
- Save toggle width matches the setup form (`max-w-2xl`).
- Adopted design comment added at the top of `ExecutiveEqPage`.
- Unchanged: setup form and its worked example, the chat, the hint, the two disclosures, the progress panel's trend and "Clear history", saved data keys (`v2`, `progress.v1`), all actions and confirms.

## Verified
- `npx tsc --noEmit -p .` in `webui/`: 0 errors (project-wide at the end of this run).
- Playwright `communicate-executive-eq.spec.ts` on the QA server: 6 of 6 passed (run after the changes, with the setup toggle fix).
- Screenshots on the QA server with fake saved data for qa025: meeting with grades (1366 and 390, light and dark), meeting with no review yet (1366 and 390, light and dark), setup (1366). No sideways overflow, no console errors.
- Live "Ask coach" on the QA server (its model calls fail there): the server message shows in the coach panel with `role="alert"`, the draft is kept, and the previous review stays with its quoted reply above.

## Not verified
- A successful AI review, a successful NPC reply and the hint: QA has no model, so filled states are fake data written to qa025's saved session file (`sessions-practice.executive-eq.json`). That fake data is still in the QA data folder.
- Keyboard walk-through, screen reader, and contrast of the muted example text (not measured).
- Phone: the Next.js dev indicator overlaps the composer in QA screenshots (dev-only).
- Existing spec covers the list and setup only; no spec covers the meeting view.

## Shared requests
- Navbar on phones: the title "Communicate · Executive EQ" is truncated to "Communicat…" (shared navbar, `features/navigation`). A shorter subject label on phones would fix it here and elsewhere.

## Open decisions for the owner
- After a failed "Ask coach", the previous review stays visible beside the error. This is kept so the person can still read it; clearing it on error is a one-line change if you prefer.
- Grades appear in two places (header strip and progress panel). Remove the panel's chips if the duplication is unwanted.
- The white-on-green contrast question from the foundation report still applies to "Ask coach" and "Say it".
