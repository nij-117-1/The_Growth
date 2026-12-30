# 014 Negotiation (/communicate/negotiation)

Note on the task: the brief said "Task 014 (Negotiation)". In PROGRESS.md, 014 is Simulator and Negotiation is 024, which was still queued. I did Negotiation. Progress marks were not changed.

## Goal
Rehearse a pay or terms conversation before the real one, with a coach to review drafts and a debrief afterwards.
Achieved: Partly. The setup form and debrief work. On a laptop the reply box sat below the fold, and the empty state was one sentence with no example.

## What was wrong
- Empty state: one sentence in a blank card. No example of what the person would get.
- Nothing said what to do next during the talk.
- The full brief sat above the chat. At 1366 by 768 the reply box started around y 1130, so the person had to scroll past the brief to reply.
- The board's doc comment said the coach sits beside the chat. It sits under it.

## What changed
- New `components/results/NegotiationPreview.tsx`: the empty state shows the three steps (brief, talk, debrief) and a hand-written example brief, labelled "not AI output". No model call.
- New `lib/next-step.ts`: one line under the composer saying what to do next. Pure; the page reads only what is on screen.
- New `lib/brief-line.ts`: turns the brief's markdown into one plain line. The brief now shows the goal and walk-away point on one line each, and the full brief (goal, walk-away, constraints, background, issues) is in a disclosure. Applies to phones too.
- Desktop chat height reduced from 28rem to 24rem (44dvh cap). The reply box is now about 120px higher.
- Removed the `EmptyResult` import from the page (the component itself is untouched).
- Corrected the board comment. Added the "Adopted design" comment above `NegotiationPage`.
- Spec: one new test for the three steps and the example label. The existing tests are unchanged.

## Verified
- `node:test` via jiti: `lib/next-step.test.ts` 5 pass, `lib/brief-line.test.ts` 4 pass.
- `npx tsc --noEmit -p .`: no errors in `practice/negotiation` or `communicate/negotiation`.
- QA screenshots as qa014, light and dark, desktop 1366 and phone 390: empty state, mid-talk board, completed debrief (desktop). No sideways overflow, no console errors.
- Phone board checked in a viewport screenshot: one-line brief, chat and Send visible. Full-page phone shots show the sticky composer mid-page; that is a capture artifact.
- `communicate-negotiation.spec.ts` on the QA server: 8 of 8 pass.

## Not verified
- Live model calls. QA keys are dummy, so start, opponent reply, coach review and evaluation were not run on the new code. The mid-talk and debrief states used seeded data in qa014's folder.
- Phone empty state: phones show no result column without a session, so the new empty state is desktop only.
- Phone debrief: not screenshotted.
- Keyboard order, focus rings and contrast were not measured with a tool. Reduced motion relies on existing code.
- Lint: not run (not asked).
- At 1366 by 768 the composer still needs about 120px of scrolling because the shell keeps the setup form beside the result.

## Shared requests
1. `features/sessions/components/tool-sessions.tsx`: the picker needs "New session" before the form. For an app with no sessions yet, open the form straight away.
2. `features/learning/explainer/components/ExplainerPageShell.tsx`: with a result, the 380px form column stays beside the chat. A full-width result for this page would bring the reply box into view at 768 height. Could be a `layout="workspace"`-style option per page.

## Open decisions for the owner
- The brief is collapsed by default (one tap to open the full brief). Confirm that is the right default, or keep it open on desktop.
- The example brief is static text. Say if you want it generated instead.
