# Hard conversation: design

## Layout

- Desktop: the form and the list sit side by side. The list column is about 22 rem wide beside a flexible form column, from the large breakpoint up. The header, the safety line and the waiting prompt sit above both.
- Phone: one column. The form comes first, then the list. When a plan is waiting, the list moves above the form (`order-first` class on the list, below the large breakpoint).
- Not run in a browser at any width (see open questions in README.md).

## Patterns

- Form card: the plan form, with five labelled text areas, a date field, and the actions.
- Collapsible plan card: each plan is a native `<details>` element. A plan that is due opens by default.
- Status line: a polite status area for "Plan saved." and the other messages.
- Alert: the safety line sits in a bordered box; the error message uses the shared error component.
- Two-tap delete: the app's house style for destructive actions (the control asks for a second tap).

## Colour roles

- Waiting prompt and the saved-plan panel: the primary colour at low strength (a "needs attention" role).
- Due plan card: the focus ring colour as its border.
- Muted text: hints, the AI note under the form, and the date line on each plan.
- Safety box: the card surface colour with the normal text colour.

## Type and spacing

- Text areas use the larger 16 pixel text size on phones, to stop zoom on focus.
- Date field and buttons are at least 44 pixels tall.
- The plan summary is at least 44 pixels tall and wraps long text.

## Interaction rules

- Destructive actions: the plan delete is two-tap; the confirm names the plan.
- Progressive disclosure: each plan's details are collapsed until opened; a due plan opens by itself.
- Keyboard: the summary is a native disclosure control with a focus ring.
- Errors: the page scrolls to the feedback area and keeps the text.
- Print: the page hides the form and the buttons in print and opens each plan's details.
- Reduced motion: the scroll to the feedback area is instant when reduced motion is set.
- Privacy: the page states that saving only keeps the plan on the account, and that only the rehearsal step sends text to the AI model.

## Exceptions to the project UI rules (webui/AGENTS.md)

- The file marks an adopted design (design-lab, dated 2026-12-30). The reasons given in the code: plans waiting for an answer come first, and on phones above the long form; each card shows its state without opening; a count line shows progress; saving leads to "Rehearse it"; an example can fill the empty form (nothing is saved until Save); loading names the step; errors keep the text and move into view.
