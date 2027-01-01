# Bounce back: design

## Layout

**Desktop (wide window):**

- A page capped at a wide width.
- Header at the top, then the next-step card across the full width (when there is one).
- Below it, two columns from the large breakpoint up: the form on the left (wider), and the "Your entries" panel on the right (narrower).

**Phone (narrow window):**

- Everything stacks in this order: header, next-step card, form, "To try", "What I came back from".
- The save button is full width on phones.
- Tappable rows and buttons are at least 44 pixels tall.

## Patterns

- **Next-step card:** a card with a two-pixel primary border. It is the one prominent element on the page.
- **Form:** stacked labelled text areas. Each label has a hint line under it and a placeholder example.
- **Entry card:** a disclosure element (`details`) per entry. Open entries start open; tried entries start closed.
- **List:** two headed lists in the right column.
- **Empty example:** a dashed-border box with an example entry.
- **Progressive disclosure:** "What happened, and the sorting" is a closed disclosure inside the next-step card.

## Colour roles

- **Primary action:** the "I tried it" button on the next step, and the card border.
- **Secondary action:** outline buttons for "I tried it" on other entries and for the save button's neighbours.
- **Muted text:** hints, the intro, the missing line, and list notes.
- **Destructive:** the error line, and the delete button in its armed state.
- **Safety note:** accent background, accent text, and ring-coloured border.
- **Example box:** a dashed border in the default border colour.

No raw colour codes are used. All colours come from theme tokens.

## Type and spacing

- Page title: large bold.
- Next step text: large, semibold, and breaks long words.
- Section headings: semibold, small for the next-step label.
- Body text: small. Hints and notes: small, muted.
- Spacing uses the project's usual 2 to 6 unit gaps.

## Interaction rules

- **Destructive actions:** Delete uses two taps. The first tap arms it with a name: "Tap again to delete this entry". Blur disarms it.
- **Undo:** none for "I tried it". The code has no untry action.
- **Save gating:** the save button is disabled until the two required answers are filled. The reason is written under the button, and the button links to that text for screen readers.
- **Progressive disclosure:** the sorting details in the next step, and the entry details, are closed disclosures.
- **Keyboard and screen readers:** form fields have labels; the status line is a status region; the error is an alert region. The disclosure summary is at least 44 pixels tall and has a visible focus ring.
- **Reduced motion:** the page has no animation of its own.

## Exceptions to webui/AGENTS.md

This screen is marked "Adopted design" in its source. The differences from the project rules, as written in that comment, are:

- The next small step sits at the top of the page, with its "I tried it" box, so returning to it is one step on a phone.
- A count shows how many steps were tried.
- The empty states and the fields show real examples.
- The save button says what is still missing.
- Each open entry shows its step as its title.
- The sorting notes sit behind a closed disclosure.

The project rules still apply to accessibility, to keeping input and data, and to not misleading the person.
