# Pause and Reframe: requirements

Status key: Built, Partial, Not built, Unknown.

## Functional

- **PAUSE-FR-01**: The person chooses a one- or two-minute pause and starts a breathing guide.
  - Status: Built.
  - Acceptance: the minute choices show "1 min" and "2 min"; starting shows the phase words and a countdown.
  - Source: `webui/src/features/gym/feel/components/Breathing.tsx`.
- **PAUSE-FR-02**: The timer uses the clock, so a background tab still ends on time.
  - Status: Built.
  - Acceptance: the progress value is computed from the start time, not from counting ticks.
  - Source: `Breathing.tsx` (the interval effect).
- **PAUSE-FR-03**: The person can say how strong the feeling is before and after, each optionally.
  - Status: Built.
  - Acceptance: a pause with no strength saves; a pause with strengths shows them in the saved line.
  - Source: `Breathing.tsx`, `lib/pause.ts` (`describePause`).
- **PAUSE-FR-04**: A finished pause is saved only when the person chooses better, same or worse.
  - Status: Built.
  - Acceptance: the save action receives `change` and `action: "breathe"` with no family.
  - Source: `Breathing.tsx` (`persist`), `actions/inner.ts` (`saveMomentAction`), `lib/calm.ts` (`momentSchema`).
- **PAUSE-FR-05**: After a failed save the answers stay and the person can retry.
  - Status: Built.
  - Acceptance: the alert "Could not save. Your answers are kept. Try again." appears with "Try saving again".
  - Source: `Breathing.tsx`.
- **PAUSE-FR-06**: The record shows the number of pauses, how many ended better, and the newest three.
  - Status: Built.
  - Acceptance: with pauses saved, the line "N saved. You felt better after M of them." appears.
  - Source: `PauseRecord.tsx`, `lib/pause.ts` (`pauseHistory`).
- **PAUSE-FR-07**: After a save the person is offered the next steps: breathe again, see it another way, see what helps.
  - Status: Built.
  - Acceptance: the three buttons appear after the saved line.
  - Source: `Breathing.tsx`.
- **PAUSE-FR-08**: No model call is made on this page.
  - Status: Built.
  - Acceptance: no model import in `Breathing.tsx` or the pause page.
  - Source: `Breathing.tsx`, `personal/feel/pause/page.tsx`.

## Non-functional

- **PAUSE-NFR-01 (accessibility)**: the phase is a status region, the progress bar has a label and a text value, and errors use an alert region.
  - Status: Built in code. Not run with a screen reader.
  - Source: `Breathing.tsx`.
- **PAUSE-NFR-02 (motion)**: the circle moves only when motion is allowed.
  - Status: Built.
  - Source: `Breathing.tsx` (`motion-safe:` classes).
- **PAUSE-NFR-03 (retention)**: calm moments are capped at 500.
  - Status: Built.
  - Source: `webui/src/features/gym/feel/lib/calm.ts` (`CAP`).

## Open questions

- Unsaved answers are lost if the person leaves the page; the code does not warn before leaving. Not confirmed.
- Timing, progress bar and layout at phone widths: read from code only.
