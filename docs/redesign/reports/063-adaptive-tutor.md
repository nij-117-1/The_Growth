# 063 Adaptive Tutor: /learn/adaptive-tutor

Status: done, with one shared request (the session list still comes first).

## Goal
Someone stuck on one question gets it explained at their level, then answers one question to show they followed. Today's page achieves this partly: the form, explanation and reply loop work, but the person has to pass a session list before the question, and a finished lesson had no clear end or sign of progress.

## What was wrong
- The first screen is the session list ("Your lesson sessions"). The question is one tap deeper.
- The empty state gave the example only as text, so nothing could be tapped.
- The reply loop ("Your turn") had no way to say "I've got it". Every lesson ended with the same open box.
- The version bar ("Version 2 of 2") showed no progress across lessons.

## What changed
- "I get it" on the "Your turn" card. It makes no model call. It stores `understood_at` on that version and shows a status line with "Ask a new question". On desktop that button moves focus to the question box. On phones the page's own back button does the same job, so the card has no dead control there.
- The version bar shows "· N understood" once any lesson is marked.
- The empty state uses the shared `EmptyState` with three example questions. Tapping one fills the question box and does not send it.
- The phone back button in the shell is now labelled "Ask a new question" (the `backLabel` prop) instead of "New query".
- New pure logic: `lib/understood.ts` (`markUnderstood`, `countUnderstood`), with `lib/understood.test.ts` (5 tests, node:test).
- `TutorResponseSchema` gained an optional `understood_at`. Saved versions without it still load (tested).
- `useResponseVersions` gained `markAt`.
- Adopted-design comments added to `TutorPage.tsx` and `AdaptiveTutorPage.tsx`.
- Spec `learn-adaptive-tutor.spec.ts`: the signed-in account changed from e2e165 to qa063, as the brief asks for my own account. The empty-state test now also checks the example chip. The persona test is split out.

## Verified
- `npx tsc --noEmit -p .` from webui: 0 errors (whole tree at the time of the run).
- `understood.test.ts` via jiti: 5 of 5 pass.
- Playwright, both adaptive-tutor specs (12 tests) against 127.0.0.1:8120: 12 passed.
- Screenshots at 1366 and 390, light and dark: no sideways scrolling, no console errors from this page.
- Flow, using fake versions in the QA data folder: empty state, filled lesson, "I get it", "Ask a new question" (focus lands in the question box on desktop), and an error from the dummy model key. The error keeps the typed question and shows a plain alert; the submit button returns to "Explain it to me" about 6 seconds later.

## Not verified
- A real explanation and a real reply turn: QA has no working model, so the filled states use fake stored versions.
- Screen reader announcements and a keyboard-only walk through the whole loop.
- Tablet widths (between 768 and 1023) were not screenshotted.
- The `tutor-helpers.test.ts` file still fails to run with plain jiti (`@/lib/random-choice` not found). It fails the same way before this change: `options.ts` already imported that alias.
- On phone pages I saw a console 500 from `TrendsPage.tsx` (`../../lib/recent-topics` missing). That is another agent's file; this page is not affected.

## Shared requests
- `features/sessions/components/tool-sessions.tsx`: when a tool has a last-used session, let a picker page open it straight away (the `openOnlySession` idea) and keep an "All sessions" control. Today `picker` always shows the list first, and without `picker` the list and session switching disappear. Adaptive Tutor would then start on the question.
- `ExplainerPageShell`: expose the phone phase (for example `showForm` or a ref) so a page can return to the form and focus a field from its own button. The `backLabel` workaround covers this app only.

## Open decisions for the owner
- Keep the session list as the first screen, or ask for the shared change above.
- Learning style defaults to "Random". Keep it, or default to a fixed style?
- "I get it" is local-only. Should understood lessons later feed a progress view on the Learn hub?
