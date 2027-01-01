# Get known: design

## Layout

**Desktop (1366 by 768 and wider).** The page title and the path line sit at the top, with the safety panel folded under them. Below that, two columns side by side: "My work", "Your next step" and the ideas ladder on the left; "Your one page" on the right, which stays in view as the person scrolls (sticky from the large breakpoint). The content is capped at about five columns wide.

**Phone.** One column. The path line and the safety panel come first. Then "My work" and "Your next step". The one page follows, with its preview, and the editor folds away under it.

## Patterns and where they appear

- **Entry card**: each piece of work, with the title, type and date, the note, and the three buttons (open link, edit, delete).
- **Next step card**: one idea, with its reach, how-to text and "I did this".
- **Folded ladder**: the full list of ideas, folded under the next step.
- **Preview with copy and download**: the one page.
- **Folded editor**: name, About me, ticks and the AI helper, folded under the preview.
- **Dialog form**: the add or edit form for one entry.
- **Example page**: the sample profile before a path exists, labelled as an example.
- **Two-tap button**: delete an entry.

## Colour roles

- Primary action: "Add your work", "I did this", "Save", "Save for next time".
- Attention: the "Try this next" idea is shown with a filled button; done ideas show "✓ Done".
- Destructive: the armed delete button.
- Error text: the alert lines.
- Muted text: counts, reach and type labels, how-to text, hints.
- Surface: cards use the card surface; the safety panel uses the muted surface.

Raw colour values are not used in this app's own code.

## Type and spacing

- Page title large and bold; section headings semibold.
- Field text is 16 pixels in the dialog on phones so it does not zoom on focus.
- Buttons and the tick rows are at least 44 pixels tall on phones; from the large breakpoint they are smaller.
- Long titles and links break onto more lines (`break-words`); the delete button can wrap its text.

## Interaction rules

- Deleting an entry is a two-tap action and the armed text names the entry. Nothing is undone after the second tap.
- Focus moves to the status line after a delete, so a keyboard user hears what happened.
- The dialog cannot be closed while saving.
- The tick boxes decide what is on the page; the one page updates at once.
- The draft is always labelled AI-made and can be edited before use.
- Keyboard and screen reader: icon-only actions have labels; the preview region can be focused and scrolled; the status line is a live region.
- Reduced motion: no motion is added by the app's own code.

## Exceptions to the project UI rules (webui/AGENTS.md)

- The page carries an "Adopted design" note (design-lab, 2026-12-30), in `KnownApp.tsx`. Its stated differences:
  - One screen instead of three tabs, so the one page sits beside the work list and is always in view.
  - The ideas ladder folds under the next step.
  - Profile editing is folded away under the preview.
  - The first-run state shows a labelled example page.
- The delete action has no confirm dialog. It uses the two-tap pattern, which the house rules allow.
