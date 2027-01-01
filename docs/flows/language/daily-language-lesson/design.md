# Daily Language Lesson: design

## Layout

- **Desktop**: a single column capped at about 768 px (`max-w-3xl`). The start card shows the three stations side by side (three columns from the `sm` breakpoint). In session, the three stations stay in one compact row above the step heading.
- **Phone**: one column. The stations stack in a row of three compact tiles (no detail text in session). The start button is full width. Buttons are 44 px tall on phones (`h-11`) and 36 px from `md` up (`md:h-9`).
- The pair bar sits under the page header and above the session card.

## Patterns

- **Station track** (`SessionTrack`): an ordered list of three stations. Each has a numbered dot, a label, a status line and, before the session, a detail line. Current station: primary border and light primary tint.
- **Card**: the session card; step content uses plain sections with a divider.
- **Form**: the reply text area with a submit button under it, in the "Use" step.
- **Disclosure**: "Show meaning" is a native `<details>` under each character line.
- **List**: phrases in a bordered list; corrections in a bordered box.

## Colour roles

- **Primary action**: the main button on each step.
- **Done station**: primary fill with a check mark.
- **Current station**: primary outline and light primary background.
- **Skipped station**: muted fill with a minus mark.
- **Upcoming station**: card background with a border and muted text.
- **Muted text**: explanations, readings and statuses.
- **Error**: destructive text and border (via the shared error state).
- **Correction**: the "A better way to say it:" label is the plain body colour; the corrected line is large text.

## Type and spacing

- Page title comes from the shared header component. Step headings are larger text (`text-lg`, semibold).
- Target-language lines are large and bold (`text-lg`, semibold). Readings are italic and muted.
- Spacing: `space-y-4` between step blocks; `space-y-2` inside lists.

## Interaction rules

- Nothing destructive needs a confirm here. "Start another session" only clears the browser session.
- Every step can be skipped, except Review, which ends with "Stop for now" or "Continue".
- Progress survives a reload through the browser session (18 hours).
- Keyboard: every button and the reply field are reachable; the station list has a label and marks the current station with `aria-current="step"`.
- Status messages use `role="status"` (step line, "Reading your answer…"). Errors use the shared error state.
- The microphone control is labelled "Say it back" and becomes "Stop" while recording.
- Reduced motion: the progress bar on the places card is not animated here.

## Exceptions to the project UI rules (`webui/AGENTS.md`)

- The file is marked "Adopted design (design-lab, 2026-12-30)". The comment says it differs on purpose: the three steps are one track of stations instead of a numbered text list, the start screen shows places covered, loading and errors keep the learner's typed answer, and the AI use is stated before the button. Reason given in the code comment.
- The "Places covered" bar is shown on the start card rather than behind a disclosure. Reason: it is the progress the learner is building.
