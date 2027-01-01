# CV Builder: design

## Layout

**Desktop (1366 by 768 and wider).** The page is capped at a comfortable width. Two columns sit side by side: the checklist and the form on the left, the preview on the right. The preview stays in view while the form is scrolled (sticky from the top of the window on wide screens).

**Phone.** One column. The "Before you apply" card comes first, then the form, then the preview with its buttons. The text boxes take the full width and the tick list is one item per row.

## Patterns and where they appear

- **Checklist card with jump links**: above the form only.
- **Grouped form (fieldsets with legends)**: About you, Work and study, Work you can show.
- **Tick list**: the work lines, each a full-width row with a large tick box.
- **Empty state with one action**: the work list, when there is no work yet.
- **Document preview**: the right-hand card. Dashed border and an "Example" badge when the CV is blank.
- **Folded plain text**: under the preview.
- **Status line**: "Saved." and copy messages, announced as they change.

## Colour roles

- Primary action: "Save" and the tick boxes (accent colour).
- Example marking: the dashed border and the "Example, not your CV" badge use the muted surface.
- Muted text: hints, counts, footnotes.
- Error text: save and load errors.
- Surface: cards and the preview use the card surface.

Raw colour values are not used in this app's own code.

## Type and spacing

- Title large and bold; section titles semibold; preview name large and bold.
- Field text is 16 pixels on tablets (set in `work/layout.tsx`) to avoid zoom on focus.
- Tick rows and buttons are at least 44 pixels high.
- The preview list uses bullets with a small gap between items.

## Interaction rules

- "Save" is the only way to keep changes. A warning appears while changes are unsaved, and the browser asks before the page closes.
- Copy and download are disabled while the CV is blank, so an example cannot be copied.
- The checklist link moves focus to the field, so typing goes straight there.
- The preview text and the plain text are the same content, so what is copied is what is seen.
- Keyboard and screen reader: every control is reachable, tick rows are labels wrapping their boxes, the preview has a label naming whether it is an example, and copy results are in a live region.
- Reduced motion: no animation in this page.

## Exceptions to the project UI rules (webui/AGENTS.md)

- The page carries an "Adopted design" note (design-lab, 2026-12-30). Its stated differences:
  - A "Before you apply" list of what is missing, with jump links, sits above the form.
  - The preview is a rendered document, not raw Markdown, beside the form on desktop and below it on phones.
  - A blank CV previews a labelled example that cannot be copied.
  - "Work you can show" has a real empty state with the place to add work.
  - Unsaved changes are shown and guarded before leaving the page.
  - Nothing is sent to a model.
- The preview is a fixed card, not a print layout. The code gives no reason for this choice.
