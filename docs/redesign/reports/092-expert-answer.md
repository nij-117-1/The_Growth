# 092 Expert Answer (/test-yourself/expert-answer)

Status: done for the planned changes. Spec partly verified (see below).

## Goal
Give a person a strong model answer to a hard question, the key concepts it covers, and the follow-up questions they might face, so they can see what a good answer sounds like and prepare for the next question. Users: anyone practising for interviews or hard conversations, usually on a phone or a laptop.

## Is it achieving it?
Partly. The answer and follow-ups work on desktop. On a phone the example questions were only in the result column, which a phone shows only after a first answer, so a new user saw an empty form with no starting point. A follow-up question replaced the answer being read, and the stored result kept only the latest answer, so nothing could be reopened. The answer did not say which question it responded to.

## What changed
- Example questions sit in the form column while the question box is empty (phone and desktop). They hide once a question is typed.
- The empty result panel now explains what you get, instead of repeating the examples.
- "Past results": the last 20 answers, newest first, labelled by question. Tap "Open" to reopen the form and answer. Uses the shared `useResultHistory` and `ResultHistory` (no change to them). Follow-ups add to the list rather than erasing the answer.
- Each answer shows "Question: ..." above it.
- New pure helper `lib/answer-label.ts` (question to a short label, cut at a word boundary).
- `AnswerResponseSchema` gained an optional `question`. Older saved answers still parse.
- Adopted-design comment added above `AnswerForm`.

Unchanged: props, server action, AI prompt, the Generate button, copy, download, regenerate, key concepts, follow-up buttons, stop waiting, draft reset and clear, and the session picker.

## What I verified
- TypeScript: `npx tsc --noEmit -p .` gives 0 errors in the whole webui.
- Unit tests (node:test): `types/index.test.ts` 13 of 13 pass (2 new). `lib/answer-label.test.ts` 5 of 5 pass (new).
- Screenshots of the QA account qa092 (seeded answers in its session data): desktop 1366 light and dark, phone 390 light and dark, no sideways scrolling, no page errors from this page.
- Seen: empty state with examples on phone and desktop; filled answer with Past results, follow-ups and actions (desktop); phone form page with "View last result" and Past results; dark loading state with "Stop waiting".
- Playwright spec `test-yourself-expert-answer.spec.ts`: 3 of 5 on the first run. Two failed: one at sign-in (redirect to /login, the same kind of flake noted in 001) and one where the session buttons were still disabled after load (slow dev server). Re-run: 5 of 5 passed. The spec was not changed; its assertions still match the screen.

## What I did not verify
- The error alert on a failed generation (QA AI keys are dummy; the run was still in flight when captured). The error path is the shared `FormActions`, unchanged.
- The success path from a real model call. Results were seeded into the QA data folder.
- Opening a past result on a phone and the result page at 390 (only the form page and the seeded desktop result were seen).
- Keyboard walk-through and screen reader on the new Past results list (it reuses the shared component, which has buttons with visible focus).
- The phone "Open" flow for history entries.

## Shared requests
None.

## Notes for the owner
- Dev-server console on the phone showed a syntax error in `features/practice/martial-arts/components/TechniquePath.tsx` (another agent's in-progress file). It did not affect this page.
- "Clear draft" clears the current answer but not Past results; "Clear history" clears the list. This is deliberate, but say if you want one button.
- White text on the primary green is under 4.5:1 (already an open decision in 001). Not changed.
- Clicking a follow-up question replaces the form question and runs again; the earlier answer stays in Past results.
