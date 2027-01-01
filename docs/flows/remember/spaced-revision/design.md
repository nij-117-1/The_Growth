# Spaced Revision: design

## Layout on desktop

- Content is a centred column. Today and Saved sets use a maximum width of `max-w-5xl`. The one-set screen's width was not confirmed from its component.
- Today: one card at the top with the headline and action buttons on the right. Two lists below it, side by side on wide screens.
- Saved sets: a two-column grid of cards.
- One set: a single column. Recall and grade sit above the retention plan. Delete is at the bottom, apart from the other actions.

## Layout on a phone

- The Today card stacks: text first, then full-width buttons.
- Saved sets: a single column of cards. The "Create a set" button is hidden when the list is empty, and becomes a secondary-style button when there are sets.
- One set: the grade buttons sit in a row of four. The keyboard hint is hidden.
- Touch targets are at least 44 px tall on phones (the code uses `h-11` on phones and `h-9` from medium screens up).

## Patterns

- **Card**: each saved set on the list; the Today summary card.
- **List**: due sets and due questions on Today.
- **Form**: the edit panel (title and hooks).
- **Dialog**: none. Confirmation is inline (two-tap delete).
- **Tab bar**: the Memory tabs, as links (each tab keeps its own address).
- **Banner**: the due banner above the saved sets list.

## Colour roles

- **Primary action**: the Start review button and the Good grade button.
- **Due state**: a highlighted card border and a tinted background on Today when work is due.
- **Muted text**: dates, counts, and hints.
- **Destructive**: the delete confirmation (the button turns to the destructive style after the first tap).
- **Status**: the "Due" badge is the primary style; the date badge is secondary.

Raw colour values are not recorded here. They come from the shared theme.

## Type and spacing

- Page heading: a bold, tight heading (`text-xl` on phones, `text-2xl` from small screens up).
- Body: small text (`text-sm`) in muted colour for explanations.
- Vertical spacing between blocks: 4 to 6 units on desktop, 4 on phones.

## Interaction rules

- **Destructive actions**: deleting a set needs two taps. The first tap changes the button to "Tap again to delete “<title>”". Nothing is lost if you do not tap again.
- **Undo**: grades are not undone. Correct a set by editing it, or by grading it again when it is next due.
- **Progressive disclosure**: the edit panel is closed until "Edit set" is pressed. The question-bank add form is not on this screen.
- **Keyboard**: keys 1 to 4 grade the set (Again, Hard, Good, Easy). The hint is shown on larger screens.
- **Screen readers**: the grade buttons carry the next-review gap in their label. Saving shows a status message.
- **Reduced motion**: the page does not rely on motion. Skeleton loading uses a static block.

## Exceptions to webui/AGENTS.md

- The grade buttons use a label plus a keyboard hint rather than an icon-only control. This follows the project's text-first rule. No exception recorded.
- Two-tap delete is used instead of a dialog. The reason given in the code is that the confirm names the set and wraps on small screens. This is an inline pattern, not a modal dialog.
- Open question: the project rules in `webui/AGENTS.md` were not compared line by line with this screen.
