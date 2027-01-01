# My Words: design

## Layout

- **Desktop** (from `md`): two columns. The review panel is a fixed-width column (about 17 rem) on the left; the saved list fills the rest (`md:grid-cols-[17rem_1fr]`). Page width is capped at about 1024 px (`max-w-5xl`).
- **Review round**: a narrower column (about 576 px, `max-w-xl`) replaces the two columns while it runs.
- **Phone**: one column. The review panel comes first, then the search box and the list. Buttons are 44 px tall on phones and 36 px from `md`.

## Patterns

- **Card**: the review panel.
- **Figures**: two small boxes in a definition list ("Coming up", "Well known").
- **List**: one bordered list, rows separated by dividers. Each row: text, meaning, a status line, and two buttons on the right.
- **Search**: one text field above the list.
- **Empty state**: the shared empty-state component with an icon, a title, a numbered list, and buttons.
- **Dialog-free remove**: removal is at once, with an undo toast (no confirm dialog).
- **Review round card**: one card, prompt in large text, answer box after reveal, two answer buttons side by side.

## Colour roles

- **Primary action**: "Review {n}" and the round's "I knew it".
- **Outline action**: "Not yet" and "Back to my words" when more are due.
- **Due now**: bold body text on the row status; later words use muted text.
- **Memory dots**: filled primary for each stage reached; muted dots for the rest.
- **Success**: the "Saved" check on the Save button (in other tools).
- **Error**: destructive text for the round's error line.
- **Muted text**: descriptions, the note, and the source label.

## Type and spacing

- Big number on the review panel (`text-3xl`, bold). Round prompt in `text-2xl`, bold.
- Word in the list: medium weight; the reading beside it in small muted text.
- Spacing: `space-y-5` between page blocks; `space-y-3` in the list column.

## Interaction rules

- Removing is at once, with **Undo** in the toast for a short time. It is not a two-tap pattern.
- The round is the only way to answer; answers are not undone.
- Keyboard: trash icons have labels ("Remove {word}"); the listen control has a label; the search box has a label.
- Status lines use `role="status"` (the "No word matches" line, "Saving your answer…"); the round's error uses `role="alert"`.
- On phones, the listen control shows only its icon (the word is read out by screen readers through its label).
- Reduced motion: the page has no motion of its own.

## Exceptions to the project UI rules (`webui/AGENTS.md`)

- The file is marked "Adopted design (design-lab, 2026-12-30)". The comment says it differs on purpose: a review panel beside the list on desktop (one stacked column on phones), words ordered by what is due now, a memory-stage dot row per word, and a round that says when the next word comes back. Reason given in the code comment.
- Removal has no confirm step; the project rule asks for a confirm or undo. Undo is provided. Not a full exception.
