# Study Plan: design

## Layout

Desktop (from `md`, 768 px):

- Plan page: the tab row sits at the top of the page content. The Roadmaps tab is centred at up to 5xl width.
- Roadmap cards: a grid of two columns from `sm` and three from `xl`.
- Roadmap detail: one column, at up to 4xl width. The header card is on top, then the "Up next" card, the sticky progress bar, and the view switch.
- Create dialog: a centred dialog, up to `xl` wide, scrolls inside itself.

Phone (below `md`):

- Plan page: the tab row scrolls sideways. A fade on the right edge shows when more tabs are off-screen.
- Roadmap cards: one column. The search box is full width.
- Create dialog: full screen, with safe-area padding at the top and bottom.
- Roadmap detail: the header menu (three dots) holds the copy and delete actions. The instructions are behind a "Your instructions" disclosure. The save status and the undo line move to a fixed bottom bar, with safe-area padding.
- Main point and subpoint rows: the icon buttons are 44 pixels square. Their options sit in a menu.

Tablet and landscape phone (`md` to `lg`): the shared controls are kept at touch size (44 pixels tall, 16 pixel text). `webui/src/app/(authenticated)/learn/layout.tsx` sets this, so the text does not zoom when a field is focused.

## Patterns and where they appear

- Card: roadmap cards (Roadmaps tab), the header card and the "Up next" card (detail page), the Daily Plan and What To Do Now results.
- List: the main point list and the subpoints under each point (detail page), and the draft list in the create dialog.
- Dialog: the create dialog, and the confirmation dialogs for deleting a roadmap, a point, or replacing subpoints.
- Form: the create dialog (grouped in sections: "What to learn", "How it is written"), the Daily Plan form, and the What To Do Now form.
- Tab: the Plan page (Roadmaps, Daily Plan, What To Do Now), using the shared tab strip.
- Toggle group: the List and Mind map switch (a two-button group labelled "Roadmap view").
- Side sheet: the mind map's node panel opens as a sheet.
- Inline edit: renaming a point or subpoint changes the text in place, with a save and a cancel icon.
- Progress bar: one bar on each roadmap card, and one sticky bar on the detail page.
- Undo line: a status line with one "Undo" button, for 8 seconds after a removal.

## Colour roles

- Primary action: "+ Create Roadmap", "Create Roadmap", "Generate Daily Plan", "Get next actions", "Mark done" on the "Up next" card.
- Secondary or muted text: descriptions, counts, hints and the "Saving…" status.
- Warning or error: the error lines, the destructive buttons in the delete dialogs (`bg-destructive`), and the unsaved-change line.
- Success or done: done points show a filled checkbox and the "All done. Nice work." line uses the primary tint.
- Surface tints: the draft point rows use a muted background. The "Up next" card and the result callouts use a light tint of the primary colour.

The code uses the project's semantic colour names. No raw colour codes were read in these files.

## Type and spacing rules the code relies on

- Page heading: 2xl on phones and 3xl from `sm` (the list header).
- Card headings: semibold.
- Secondary text: small and muted.
- Field text: 16 pixels on touch-sized screens (see Layout).
- Spacing: 4 to 6 units between sections on the detail page.
- Truncation: the roadmap name on the sticky bar truncates to one line. The Next line on a card truncates. On phones the list header description is clamped to two lines.

## Interaction rules

- Destructive actions:
  - Deleting a roadmap needs a confirmation. The delete is permanent.
  - Deleting a point or subpoint is undoable for 8 seconds after a point is removed from the screen. Points that have children show a confirmation first.
  - Replacing the subpoints under a main point needs a confirmation, and says it cannot be undone.
  - "Reset" in What To Do Now needs a second tap ("Confirm reset").
- Progressive disclosure: the search box appears only with more than three roadmaps; the optional fields are in a collapsed group; the subpoint options and the instructions are behind a disclosure on phones.
- Keyboard: "Continue" moves focus to the target point's checkbox. Ctrl or Cmd with Enter submits What To Do Now. Escape cancels an inline rename.
- Screen readers: status messages use `role="status"` (for example "Saving…" and "Removed …"). Errors use `role="alert"`. Icon-only buttons have labels. The expand buttons set `aria-expanded`.
- Reduced motion: the scroll to the target point is instant when the person prefers reduced motion.
- Saving: the app saves as the person works, so there is no save button. A failed save keeps the change on screen and offers "Retry save".

## Exceptions to the project UI rules (webui/AGENTS.md)

The code marks two of its designs as "Adopted design (design-lab, 2026-12-30)" in comments:

- The list view leads with an "Up next" card, with its milestone and a "Mark done" button. The sticky bar shows only the subject and the progress. The reason given in the code: the next step should be one tap away.
- The roadmap list leads with one "Up next" step across all roadmaps, the cards drop the decorative icon tile to show more progress, and empty states give a real example. The reason given in the code: to show more progress and give a real example.

Checked against the rules in `webui/AGENTS.md` (UI and UX rules, lines 16 to 26):

- Touch targets: 44 pixels on phones is used for the main buttons, icon buttons and checkboxes. Met in the code read.
- Theme tokens: no raw colours were found in these files. Met.
- Destructive actions: each has a named confirmation (roadmap, point, subpoints) or an undo (point removal, 8 seconds). Met.
- AI output: the notice "When you generate points, your subject, levels, and instructions are sent to an AI model." and the panel "How the AI was asked to write this roadmap" are shown. The generated points themselves are not marked as AI-generated on the list. This is a gap against the rule "label output as AI-generated".
- Show every state: the empty, loading, error and success states are described in `flow.md`. The loading files' text was not read.
- Desktop first: the layout was read from the class names. It was not run at 1366 by 768 or 1920 wide.
