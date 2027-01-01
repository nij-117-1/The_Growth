# Debate: flow

## Pages in order

1. Open the page (route `/communicate/debate`). The Set up step is shown, with the last saved form values (or the defaults) and the record of earlier debates below when no debate is open.
2. Set up: choose a topic (typed, or "Surprise me"), the opponent's archetype, speech style, intensity (1 to 10), influences, the side the person argues (pro, con, or both), and press start. The app writes two personas.
   - Branch: "Surprise me" fills the topic from a preset (no model call).
   - Branch: a topic can be improved or replaced by a suggestion from the model.
3. Argue: the person takes turns with the opponent. Each turn the person types a statement or asks the AI to write one, optionally with a strategy (attack, defend, or counter), evidence and a length.
   - Branch: a typed statement gets a coach note.
   - Branch: the opponent's turn shows its argument in the chat and its notes in the side panel.
4. Verdict: the person ends the debate. The judge gives the scores, the winner, the strongest and weakest argument, and the reasons.
5. Record: after the debate is judged, it is listed in the record. Starting a new debate archives the verdict first.

## Page spec: Debate (route `/communicate/debate`)

### Identity

- Route: `/communicate/debate`.
- Source: `webui/src/app/(authenticated)/communicate/debate/page.tsx` (route, renders `DebatePage` inside `ToolSessions`) and `webui/src/features/practice/debate/components/pages/DebatePage.tsx` (client component, marked `"use client"`).
- Route group: `(authenticated)`, not part of the URL.

### Purpose

Let the person argue a position against an AI opponent and get a judge's verdict.

### Layout regions

1. Shell title "Debate Engine" and the three steps "Set up", "Argue", "Verdict".
2. Left or top: the set-up form (topic, side and persona fields).
3. Right or below: the board (the chat and statements), the composer, and the notes panel during a debate; the verdict after judging.
4. Below the form when no debate is open: the record.

### On-screen text

Steps and shell (`DebatePage.tsx`):

- Step labels: "Set up", "Argue", "Verdict".
- Title: "Debate Engine".
- Description and other shell text (from `ExplainerPageShell`) were read only by name; not listed.

Form defaults (shown on first open): archetype "Cynical Academic", speech style "data-driven", intensity 7, influences "Keynes, Behavioral Economics", topic "Universal Basic Income", side "con", and the person's side "pro".

Validation messages (`features/practice/debate/types/index.ts`):

- "Pick an archetype"
- "Describe the speech style"
- "List some influences"
- "Type a topic, or press Surprise me."
- "Keep the topic under 300 characters."

Topic field (`DebateTopicField.tsx`): the shortcut "Surprise me" (picks a preset with no model call). Other shortcut labels were not read in full.

Form labels and custom placeholders (the `CustomSelectField` and `InputField` components) are read from the page's field components; the full label list was not read. Options come from `lib/options.ts` (presets for archetype, influence, style and topic).

Record and states:

- Empty record: shown while no debate is open and no verdicts are saved (the record component's text was not read).
- Loading: the shared request hook shows the pending state for the step in progress.
- Error: each action's failure message is shown by the step. The typed text is kept.
- Success: the verdict step and the record entry.

Actions (documented by purpose; button labels were not read in full):

- Start a debate: creates the two personas; the page stores both and opens the Argue step.
- Opponent turn: the opponent writes its argument. Its argument appears in the chat.
- Typed statement: the person writes a statement and sends it; a coach note is requested for it.
- AI statement: the person asks the AI to write the next statement for their side, optionally with a direction.
- End debate: the judge gives the verdict.
- New debate or clear: the verdict is archived first and the session is cleared.

Data on this page: see [data.md](data.md).

## Open questions

- The button labels and messages on the Argue and Verdict screens were not read (`DebateComposer.tsx`, `DebateBoard.tsx`, `DebateVerdict.tsx`, `CoachCard.tsx`, `DebateRecord.tsx`).
- The exact labels of the form fields beyond the ones listed above were not read in full.
- The "Notes on the last turn" heading is taken from a code comment in `types/index.ts`; its on-screen text was not confirmed.
