# Feel: requirements

Status key: Built (code does it), Partial (some of it), Not built, Unknown (could not confirm by reading).

## Functional

- **FEEL-FR-01**: The page shows a "How are you right now?" card with seven feeling choices.
  - Status: Built.
  - Acceptance: each family chip from `FAMILIES` appears and can be chosen.
  - Source: `webui/src/features/gym/feel/components/HowNow.tsx`, `.../types.ts`.
- **FEEL-FR-02**: Choosing a feeling shows five strength choices, and choosing a strength shows one matched action.
  - Status: Built.
  - Acceptance: picking a feeling then a strength shows the action title from `ACTIONS`.
  - Source: `HowNow.tsx`, `MatchedAction.tsx`, `lib/calm.ts` (`matchAction`).
- **FEEL-FR-03**: After the action, the person says how strong the feeling is now, and the result is saved.
  - Status: Built.
  - Acceptance: a save writes one calm moment with the correct change (better, same or worse).
  - Source: `MatchedAction.tsx`, `actions/inner.ts` (`saveMomentAction`).
- **FEEL-FR-04**: The record shows the number of saved check-ins and the most recent one, or says that nothing is saved yet.
  - Status: Built.
  - Acceptance: with no data, the empty text appears; with one check-in, "Last check-in:" appears.
  - Source: `YourRecord.tsx`, `lib/record.ts`.
- **FEEL-FR-05**: The record names the action that has helped most often, with counts.
  - Status: Built.
  - Acceptance: an action with at least one "better" result appears as "What usually helps:".
  - Source: `lib/record.ts`, `lib/calm.ts` (`whatHelps`).
- **FEEL-FR-06**: The page does not send what the person writes to a model.
  - Status: Built for the page and its own tools. The conversation link leaves to another app that does call a model.
  - Acceptance: search of `webui/src/features/gym/feel` finds no model call outside `actions/talk.ts`, which is used only by `/communicate/everyday-talk`.
  - Source: page text in `personal/feel/page.tsx`.
- **FEEL-FR-07**: Crisis help is always within reach, closed until opened.
  - Status: Built.
  - Acceptance: "I need help now" is on the page and lists numbers per country.
  - Source: `SafetyNote.tsx`, `lib/helplines.ts`.
- **FEEL-FR-08**: The page requires a signed-in user and reads only that user's data.
  - Status: Built.
  - Acceptance: the page calls `validateIdentity()` before any read.
  - Source: `personal/feel/page.tsx`, `lib/inner-store.ts`, `lib/store.ts`.

## Non-functional

- **FEEL-NFR-01 (accessibility)**: every chip and link has a focus ring and a minimum touch height; the save result is announced.
  - Status: Built in code. Contrast and keyboard order not run in a browser.
  - Source: `HowNow.tsx`, `MatchedAction.tsx`, `Chip.tsx`.
- **FEEL-NFR-02 (language)**: all on-screen text is English. Dates use the en-GB style in `YourRecord.tsx`.
  - Status: Built.
  - Source: `YourRecord.tsx`.
- **FEEL-NFR-03 (retention)**: the check-in list is capped at 500 and calm moments at 500.
  - Status: Built.
  - Source: `lib/checkins.ts`, `lib/calm.ts` (`CAP`).
- **FEEL-NFR-04 (performance)**: the record is built on the server in one read of each store.
  - Status: Built. No timing measured.
  - Source: `personal/feel/page.tsx`.

## Open questions

- Reflection Journal link (`/personal/motivation/reflect`): current state not confirmed.
- Loading and error states for this page: no route files found; behaviour not run.
