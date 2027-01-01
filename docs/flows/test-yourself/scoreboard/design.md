# Scoreboard: design

This file describes how the Scoreboard looks and behaves. The project rules are in `webui/AGENTS.md` (section "UI and UX rules").

## Layout on desktop

- **Page width**: a centred column, about 6xl wide (`max-w-6xl`).
- **Measure buttons**: a wrapping row across the top, with "Add measure" at the end.
- **Two columns below** (from the large breakpoint): the measure details, stats, chart and history in the wide left column; the "Add a result" card in a 20rem right column, placed at the top of the right side.
- **Download button**: below the board, outline style.
- **Empty state (no path)**: one card, with the three steps in a row of three (from `sm` up) and the example box below.

## Layout on a phone

- **Single column**: the measure buttons wrap; the details, stats, chart, history and result form stack in that order.
- **Stats**: stacked, one per row, below the `sm` breakpoint.
- **Steps on the empty state**: stacked.
- **Touch size**: buttons and fields are at least 44 pixels tall (`min-h-11`), from the page classes and the section layout.

## Patterns and where they appear

- **Measure chip**: a button with two lines: the measure name and "Latest [value]" (or "No results yet"). The chosen measure has a border in the primary colour and a muted background. Used in the measure row.
- **Stat box**: a bordered card with a label, a large value and a detail line. Three across, for "Personal best", "Latest" and "Since last time".
- **Progress bar**: a thin bar in the primary colour with a text line under it.
- **Chart**: a line drawn on a grid, with date labels under it; a description for screen readers.
- **History list**: a list of rows, the best row tagged "Personal best", each with Edit and Delete.
- **Starter cards**: bordered cards in a grid (two columns from `sm`, three from `lg`) with a plus icon, the name and a hint.
- **Form card**: a bordered card with a heading; the form inside.
- **Two-tap delete**: "Delete measure" and row "Delete" change their label to "Tap again to delete ..." on the first tap.
- **Safety line**: a muted sentence at the bottom of the board.

## Colour roles

- **Primary action**: "Save result", "Add measure", the chosen measure's border, the progress bar fill, and the latest chart point. Tokens: primary.
- **Personal best tag**: a muted tag.
- **Muted text**: hints, details, help lines, the safety line. Tokens: muted-foreground.
- **Error**: form errors and alerts. Tokens: destructive.
- **Surfaces**: cards and stat boxes use the card surface and border; the example box uses the muted surface.

## Type and spacing

- Stat values are large and bold (about 24 pixels) and wrap if long.
- Measure names and headings are semibold.
- The board uses a gap of about 16 pixels between its blocks.
- Text fields use 16 pixels on phones and tablets (`layout.tsx`).

## Interaction rules

- **Two-tap confirm** for "Delete measure" and for each result's "Delete". The label names what will be deleted ("Tap again to delete “[name]” and its N results"). The confirm lapses after 5 seconds (`CONFIRM_MS = 5000` in `ConfirmDelete.tsx`).
- **Unit lock**: the unit cannot be changed after a measure is saved, with a note in the code ("The unit is fixed once made, because saved numbers would change their meaning.").
- **Progressive disclosure**: the history shows the first rows and "Show all N" for the rest. The measure form and the starter list open only when asked.
- **Saving**: the form shows "Saving…" while it runs; a saved result announces "Saved." or "Saved. That is your new personal best." in a live line.
- **Keyboard and screen readers**: the measure buttons are a labelled group ("Choose a measure") with pressed states. Edit buttons are labelled with their value. The progress bar is a labelled progress element with a text value. The chart has a description. Errors use `role="alert"`.
- **Reduced motion**: the progress bar's width change uses `motion-safe`.

## Exceptions to `webui/AGENTS.md`

The board carries an "Adopted design (design-lab, 2026-12-30)" comment. Its stated differences:

- **Each measure chip shows its latest value**, so all numbers are visible at once. Reason in the code: the numbers are visible together.
- **"Since last time" gives a signed amount** and says whether it is better or worse. Reason in the code: a plain sign and a word, not only colour.
- **The empty state shows three steps and a labelled example**, so the person sees what the page holds before making a path. Reason in the code (`scores/page.tsx` comment).

Not an exception: the two-tap confirm, the 44-pixel touch targets and the accessible labels follow `AGENTS.md`.
