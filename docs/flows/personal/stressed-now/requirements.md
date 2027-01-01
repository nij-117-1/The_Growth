# Stressed now: requirements

Status key: Built, Partial, Not built, Unknown.

## Functional

- **STRESSNOW-FR-01**: The person can write worries and add each one to a list.
  - Status: Built.
  - Acceptance: typing text and pressing Add adds it as an unsorted item; empty text adds nothing.
  - Source: `webui/src/features/gym/feel/components/StressNow.tsx` (`add`).
- **STRESSNOW-FR-02**: Each worry can be sorted as "I can act" or "Let go for now", and tapping again clears the sort.
  - Status: Built.
  - Acceptance: the two toggle buttons show pressed state and change the count line.
  - Source: `StressNow.tsx` (`sort`, `SORT_OPTIONS`).
- **STRESSNOW-FR-03**: The person picks one "I can act" worry and sees its first step.
  - Status: Built.
  - Acceptance: the status line reads "Now do the first small step of: …. Ten minutes is enough to begin."
  - Source: `StressNow.tsx`.
- **STRESSNOW-FR-04**: A two-minute breathing guide with in and out phases and a stop button.
  - Status: Built.
  - Acceptance: starting shows "Breathe in" and "Breathe out" and the countdown; at the end "Time is up. Notice how your body feels now." appears.
  - Source: `webui/src/features/gym/feel/components/StressBreath.tsx`, `lib/breath.ts`.
- **STRESSNOW-FR-05**: Worries are not saved.
  - Status: Built.
  - Acceptance: after reload the worry list is empty; no request carries worry text.
  - Source: `StressNow.tsx` (state only); `actions/inner.ts` (`recordDrillAction` takes only "stress" or "wait").
- **STRESSNOW-FR-06**: A worry that matches the danger word list shows a safety panel with helpline information.
  - Status: Built for the listed phrases. The list is short and English-focused.
  - Acceptance: a phrase such as "want to die" in a worry shows the panel with "You matter, and you don't have to handle this alone."
  - Source: `webui/src/features/gym/feel/lib/safety.ts`, `.../components/SafetyNote.tsx`.
- **STRESSNOW-FR-07**: The first pick from the no-pick state records one drill entry.
  - Status: Built.
  - Acceptance: one new activity entry labelled "Stress sort".
  - Source: `StressNow.tsx` (`onClick` of the pick button), `actions/inner.ts`.
- **STRESSNOW-FR-08**: Back link returns to Feel.
  - Status: Built.
  - Acceptance: "← Feel" goes to `/personal/feel`.
  - Source: `webui/src/features/gym/feel/components/BackToFeel.tsx`.

## Non-functional

- **STRESSNOW-NFR-01 (accessibility)**: the sort buttons expose pressed state; the progress line is a labelled list; the reduced-motion rule is applied to the breathing circle.
  - Status: Built in code. Not checked with a screen reader.
  - Source: `StressNow.tsx`, `StressBreath.tsx`.
- **STRESSNOW-NFR-02 (privacy)**: no worry text leaves the browser.
  - Status: Built. Verified by reading the drill action signature.
  - Source: `actions/inner.ts` (`recordDrillAction(drill: "stress" | "wait")`).
- **STRESSNOW-NFR-03 (failure)**: a failed drill record is dropped silently, so the page keeps working.
  - Status: Built as coded. Whether losing the record is acceptable is a product question. Open.
  - Source: `StressNow.tsx` (`.catch(() => {})`).

## Open questions

- The drill record is not shown to the person anywhere on this page. Whether it should be is not specified in the code.
- Layout at phone widths and colour contrast were not checked in a browser.
