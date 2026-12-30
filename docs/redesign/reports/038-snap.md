# 038 Snap and Learn (/linguistic/snap)

Goal: a learner photographs a sign, menu, label or bill and understands each line, what to do, and which words are worth saving. Nothing about the photo is kept.

Is it achieving it: Partly. The result was good once it appeared. Before it, the page gave no sense of what was missing, and the photo disappeared once the result arrived, so a learner could not match a line to the sign it came from.

## What was wrong
- The disabled "Explain photo" button gave no reason it was disabled (pair or photo missing).
- The empty state was a text-only card, with no example of what a result looks like.
- The chosen photo vanished from the result, so lines could not be checked against it.
- "What to do", the most useful line of a result, was a plain inline sentence.
- No way to copy all the lines at once (one line at a time only).

## What changed
- Next-step line under the photo buttons: "Next: choose a language pair." then "Next: take a photo or choose one." Hidden when ready or while running. Pure helper `snapNextStep`.
- Empty state keeps its original title and description, plus a worked example card, labelled "Example only, not from your photo".
- Result shows the photo as a thumbnail beside the summary.
- "What to do" is a bordered block with a left accent bar (theme tokens), full width.
- "Copy all lines" (shared CopyButton, 44px on phones). Pure helper `linesAsText`.
- Adopted-design comment at the top of SnapPage.tsx.
- Unchanged: server action, schema, prompt, limits, privacy note, stored data (Snap stores only the existing practice record), props of shared components.

## Verified
- Unit tests: `snap.test.ts`, 14 of 14 pass (3 new).
- TypeScript: `npx tsc --noEmit -p .` over webui gives no output (no errors).
- Playwright `linguistic-snap.spec.ts`: 6 of 6 pass on the QA server (one new example assertion, one new next-step assertion).
- Screenshots at 1366 and 390, light and dark: real page empty state (desktop), filled result with fake data (desktop light and dark, phone light and dark, result page), photo chosen (desktop dark, phone light), error state (phone light, desktop run). No sideways overflow; no console errors.
- Error state: server returns "Add a model profile in Settings > AI..." in a role=alert under the form, photo kept.
- QA account qa038 was given a language profile (copied from another QA account's file, in the QA data folder only).

## Not verified
- Real model output. QA has dummy keys, so the filled result was shown with fake data rendered through the real components (a temporary fixture route, now deleted). The success path through the server action was not run.
- Screen reader and keyboard walk-through. Contrast of the "What to do" block and the example card was checked by eye, not measured.
- Camera capture on a real phone (`capture` attribute).
- `explain.test.ts` does not run with the plain jiti command: `Cannot find module '@/lib/action-result'` (path alias not resolved). The file is unchanged by this task; this is the same plain-jiti limitation as before.

## Shared requests
None.

## Considered and not built
- Auto-explain when a photo is chosen: fewer taps, but it sends a photo to a model without an explicit press. Kept the button.
- Saved history of snaps: useful for review, but it conflicts with "this app does not save the photo" and needs a storage decision.

## Open decisions for the owner
- Should Snap keep a history of results (text only, scoped to the user), or stay stateless as now? If yes, the privacy note needs updating.
- The language-pair warning box above the form is the shared ToolLanguagePair component; it is not changed here.

## Files changed
- webui/src/features/linguistic/snap/components/SnapPage.tsx
- webui/src/features/linguistic/snap/components/SnapResultView.tsx
- webui/src/features/linguistic/snap/lib/snap.ts
- webui/src/features/linguistic/snap/lib/snap.test.ts
- test_setup/e2e/specs/linguistic-snap.spec.ts
- docs/redesign/reports/038-snap.md
- Temporary and removed: webui/src/app/(authenticated)/linguistic/snap/qa-fixture/page.tsx and webui/src/features/linguistic/snap/components/QaFixture.tsx
