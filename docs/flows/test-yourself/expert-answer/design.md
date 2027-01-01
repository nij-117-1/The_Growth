# Expert Answer: design

This file describes how Expert Answer looks and behaves. The project rules are in `webui/AGENTS.md` (section "UI and UX rules").

## Layout on desktop

- **Two columns** from the large breakpoint (`lg`): the form on the left, about 380 pixels wide, sticky; the answer on the right. Grid set in `webui/src/features/learning/explainer/components/ExplainerPageShell.tsx`.
- **Answer card**: a single card, or, for answers with "## " sections, a stack of section cards with no outer card (`AnswerResult.tsx`).
- **Session list**: one centred column before the form.

## Layout on a phone

- **Two pages, one at a time** (below `lg`): the form page with "Generate Answer" at the end, and the answer page. "New query" returns to the form; "View last result" opens the last answer.
- **Submit button**: sticks to the bottom of the screen while the form is open.
- **Examples and follow-up buttons**: full width, wrapped text, at least 44 pixels tall.
- **Touch size**: 44 pixels for buttons on tablets and landscape phones, from the section layout.

## Patterns and where they appear

- **Example buttons**: outline buttons in a column, under the question box, while it is empty.
- **Folded panel** ("More options"): `MoreOptions`, a native disclosure. Its summary shows Difficulty, Response Format and Context.
- **Past results list**: a bordered card with a heading, a row per entry (label, time, "Open"), and a clear control.
- **Key concepts**: a folded disclosure with a bulleted list.
- **Follow-up list**: a heading and a column of outline buttons.
- **Answer card**: a card with the heading, the question line, the answer text, and the actions row.
- **Two-tap confirm**: "Clear history", "Reset to defaults", "Clear saved draft".

## Colour roles

- **Primary action**: "Generate Answer", the sparkle icon in the answer heading. Tokens: primary.
- **Muted text**: the examples heading, the follow-up heading, the question line, the save time, the AI label, the data note. Tokens: muted-foreground.
- **Surface**: the folded panel, the past results card. Tokens: card and a muted, translucent surface.
- **Destructive**: "Clear history" in its confirm state. Tokens: destructive.

## Type and spacing

- Field text is 16 pixels on phones and tablets.
- The answer heading is large and semibold; the follow-up heading is small and semibold.
- Spacing between blocks is a regular gap. Past results rows are divided by thin lines.

## Interaction rules

- **Destructive actions**: "Clear history" needs a second tap within 4 seconds (`CONFIRM_WINDOW_MS` in `ResultHistory.tsx`), and the label changes to "Tap again to clear all" in the meantime. Reset and clear of the draft use two taps.
- **Undo**: a follow-up question keeps the previous answer in Past results. "Open" swaps the current answer for a saved one, and the current one stays in history.
- **Progressive disclosure**: context and other settings are folded; key concepts are folded.
- **Screen readers**: the examples group is labelled "Or start with an example". The past results section is labelled "Past results". Errors use `role="alert"`. Busy text uses `role="status"`.
- **Reduced motion**: the spinner uses `motion-safe:animate-spin`.

## Exceptions to `webui/AGENTS.md`

The form carries an "Adopted design (design-lab, 2026-12-30)" comment. Its stated differences:

- **Examples in the form column** while the question is empty. Reason in the code: phones show the result page only after a first answer.
- **Every answer kept in "Past results"**, so a follow-up does not replace the answer being read. Reason in the code: the follow-up used to replace it.
- **Each answer shows the question it responds to** ("Question:" line). Reason in the code: a reader can tell which question an answer belongs to.

Not an exception: the AI label, the data note, the two-tap confirms and the 44-pixel touch targets follow `AGENTS.md`.
