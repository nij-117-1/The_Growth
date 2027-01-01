# Bounce back: requirements

## Functional

- **BOUNCE-FR-01 (Built).** The person can save a reflection with four answers. "What happened?" and "One small thing to try next" are required; the other two are optional.
  - Acceptance: fill only "What happened?". Save stays disabled and the line reads "To save, add one small thing to try next.".
  - Source: `webui/src/features/gym/feel/lib/calm.ts` (bounceSchema); `lib/bounce-back-view.ts` (missingForSave); `BounceBack.tsx`.
- **BOUNCE-FR-02 (Built).** The newest open entry is shown as the next step at the top of the page.
  - Acceptance: save two entries. The newer one is under "Your next step".
  - Source: `bounce-back-view.ts` (nextStepOf, splitByTried).
- **BOUNCE-FR-03 (Built).** "I tried it" records the try with an optional "How did it go?" text and moves the entry to "What I came back from".
  - Acceptance: press "I tried it" with text "Went fine". The entry shows in the tried list with "How it went" and "Went fine".
  - Source: `actions/inner.ts` (tryBounceAction); `BounceBack.tsx`.
- **BOUNCE-FR-04 (Built).** A try is recorded as an activity entry labelled "Tried again".
  - Acceptance: after a try, the activity log shows "Tried again" for today.
  - Source: `actions/inner.ts` (tryBounceAction, log).
- **BOUNCE-FR-05 (Built).** A progress line shows how many small steps have been tried out of all entries.
  - Acceptance: with three entries, one tried, the line reads "1 of 3 small steps tried.".
  - Source: `bounce-back-view.ts` (progressOf); `BounceBack.tsx`.
- **BOUNCE-FR-06 (Built).** An entry can be deleted with two taps; the armed label names "this entry".
  - Acceptance: first tap shows "Tap again to delete this entry"; second tap removes the entry and shows "Deleted.".
  - Source: `Remove.tsx`; `actions/inner.ts` (deleteInnerAction).
- **BOUNCE-FR-07 (Built).** A safety note appears when the text of any answer or try suggests danger.
  - Acceptance: type a phrase from the list in `safety.ts` into any answer. The safety note appears.
  - Source: `lib/safety.ts`; `BounceBack.tsx`.
- **BOUNCE-FR-08 (Built).** The list keeps at most 200 entries.
  - Acceptance: with 201 entries stored, the oldest is not shown after the next read.
  - Source: `lib/calm.ts` (CAP, normalizeInner).
## Non-functional

- **BOUNCE-NF-01 Accessibility (Built).** Fields have labels, the status line is a status region, the error is an alert region, and the disclosure summary is at least 44 pixels tall.
  - Source: `BounceBack.tsx`.
- **BOUNCE-NF-02 Privacy (Built).** Entries are saved to the person's account and are not sent to any AI.
  - Source: `BounceBack.tsx` (practice line); `actions/inner.ts` (no AI in the file).
- **BOUNCE-NF-03 Size limits (Built).** Each answer and the try text are limited to 1000 characters.
  - Source: `calm.ts` (bounceSchema); `BounceBack.tsx` (maxLength).
- **BOUNCE-NF-04 Language (Built).** Screen text is in English.
  - Source: `BounceBack.tsx`.
