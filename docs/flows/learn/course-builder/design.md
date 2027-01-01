# Course Builder: design

## Layout

Desktop (from `md`):

- The shared explainer shell shows the form on the left and the result on the right.
- The "Up next" card is sticky at the top of the result column from `lg` (it stays in view while the person reads a chapter).
- The outline card comes above the chapter list.

Phone (below `lg`):

- The "Up next" card moves to the bottom of the result view and sticks there as a bottom bar, with safe-area padding. It has no border or shadow, and its background is a light translucent surface.
- The form and the result are separate views; the shell's "View last result" button opens the result, and "New query" returns to the form.
- The skip button shows only "Skip" on phones; "this chapter" is hidden.
- Outline edit buttons are 44 pixels tall on phones.

Tablet and landscape phone (`md` to `lg`): the shared controls keep touch size and 16 pixel field text from `learning/layout.tsx`.

## Patterns and where they appear

- Sticky card: the "Up next" card (desktop, sticky; phones, a bottom bar).
- Form: the topic and two selects, with an AI note.
- Disclosure: the note for the next chapter ("Add a note for this chapter (optional)"), the outline ("Show outline and export"), and each chapter.
- Outline list: a numbered list with per-row icon buttons, shown only in edit mode.
- Inline edit: renaming a chapter in place, with "Save" and "Cancel".
- Chips: the key terms under each chapter.
- Callout: the analogy.
- Export row: Copy and Download at the foot of the outline card.
- Dashed or sample block: the empty state sample outline.

## Colour roles

- Primary action: "Create Outline & Chapter 1", "Start new course", "Write chapter {n}".
- Secondary action: "Skip this chapter", "Read now", "Copy Markdown", "Download .md" (outlined).
- Muted text: hints, counters, the AI notes, and "skipped" tags.
- Warning or error: the red alert lines and the "That chapter is already in the outline." message, and the destructive wording in the remove confirm.
- Active state: the "next" tag in primary colour; the "Up next" card on a primary-bordered surface.
- Surface: the "Before you start" box uses a muted surface.

The code uses theme tokens (for example `bg-card`, `bg-background/95`, `text-primary`, `text-muted-foreground`, `border-border`). No raw colours were read in these files.

## Type and spacing rules the code relies on

- The "Up next" label is extra small, uppercase and tracked, in muted text. The chapter title is semibold.
- The chapter summary line is base size and wraps on long titles.
- Markdown is rendered with `MarkdownContent`.
- The note box is base size on phones (16 pixels), so the page does not zoom on focus.

## Interaction rules

- Destructive actions:
  - Starting a new course asks first when chapters were read, and names the number of read chapters.
  - Removing a chapter asks first, naming the chapter and noting that no chapter text is lost (only unwritten chapters can be removed).
  - Read chapters are locked (no rename, move or remove).
  - Skipping is undone by "Read now".
- Progressive disclosure: the note is folded under a disclosure and opened by the person; the outline is folded under "Show outline and export"; the edit tools appear only in "Edit chapters" mode; the chapters are disclosures; the last read chapter is open by default.
- Focus management: after a chapter is written, focus moves to its heading; after a rename the field closes and focus returns.
- Keyboard: Escape cancels a rename; Enter saves it.
- Screen readers: the "Up next" card is a labelled region; each edit button has a label with the chapter number; the copy status uses `role="status"`; the duplicate warning uses `role="alert"`.
- Reduced motion: the smooth scroll to a new chapter is not checked in these files.
- AI labelling: the form note and the "Up next" card both say what data goes to the model.

## Exceptions to the project UI rules (webui/AGENTS.md)

The page is marked as an adopted design in its code:

- The "Up next" card (write, skip, and an optional note) sits at the top of the result and stays in view, as a sticky column on desktop and a bottom bar on phones. In the file's own words it sits there "instead of at the end of the chapters". The note is folded away until wanted. The empty state shows a sample outline. The AI data disclosure sits next to the write button. The session list and form are unchanged.
- The reason the code gives is to keep the next step in view while the person reads.
- The rules ask for progressive disclosure and one primary action per view. The "Up next" card has "Write chapter {n}" as its primary action and "Skip this chapter" as secondary, which matches the rule.
