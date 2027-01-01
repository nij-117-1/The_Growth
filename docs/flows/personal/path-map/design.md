# Path map: design

## Layout

**Desktop (1366 × 768 and wider).** The path view uses two columns from `lg`: the main column on the left (header, next step card, stage list) and a side column of about 20 rem on the right (start link, other goals, sources, manage). The page is `max-w-6xl` when a path is shown and `max-w-2xl` for the setup form.

**Phone.** One column, in this order: header, switcher, AI banner, next step card, stages, then the side panels (start link, other goals, sources, manage). The stages are a vertical numbered trail.

## Patterns

- **Setup card**: one bordered form with a field-type radio group, text inputs, a text area, and the create buttons stacked on phones.
- **Next step card**: the most prominent card, with a thicker primary-tinted border, progress bar, and one primary action.
- **Stage trail**: a numbered list with a vertical line. Each stage is a native `<details>`; the current stage is open.
- **Side panels**: bordered cards; "Manage this path" groups collapsed panels (`<details>`).
- **Two-tap button**: used for destructive actions; it turns red and shows the confirm text.
- **Banner**: a tinted card at the top for the AI draft.

## Colour roles

- **Primary action**: "Mark this done", "This looks right", "Create" buttons.
- **Current stage and progress**: primary border and primary fill.
- **Finished stage**: primary fill with a check mark.
- **Warning or destructive**: the error message, and the two-tap button when armed (destructive fill).
- **Muted text**: notes, stage progress, and the consent note (`text-muted-foreground`).
- **Surfaces**: cards use `bg-card`; the AI banner uses a primary tint.

No raw colour codes were found in the files read.

## Type and spacing

- Path title: large semibold. Stage titles: semibold, `break-words`.
- The setup form uses `space-y-4`; stage cards use `space-y-3`.
- Touch targets: 44 px on phones (`min-h-11`), 32 px on desktop (`md:min-h-8`).

## Interaction rules

- **Destructive actions**: two-tap. Delete path, draft again, remove stage, remove checkpoint. The armed label names what will go. The armed state returns to normal after 5 seconds.
- **AI transparency**: the setup form states what is sent. The AI banner says the draft can be wrong and asks for confirmation. The sources list carries a note to confirm with the official body.
- **Progressive disclosure**: stages are collapsed except the current one; "Manage this path" sub-panels are collapsed.
- **Optimistic ticks**: a ticked checkbox moves at once; an error shows above the path.
- **Keyboard and screen readers**: the next step progress uses `role="progressbar"`. Status lines use `role="status"`; errors use `role="alert"`. Icon-only stage moves have labels. Focus styles use `focus-visible:ring-2`.
- **Reduced motion**: the progress bar animation uses `motion-safe:`.

## Exceptions to webui/AGENTS.md

- `MapView.tsx` has an "Adopted design" comment (design-lab, 2026-12-30). It differs on purpose: the "Your next step" card sits above the stages, with the one action that matters; the stages are a numbered trail (done, here, ahead); the manage actions are grouped and collapsed in the side column.
- The setup form has no "Adopted design" comment; it follows the house rules.
- Not checked: layout at phone and desktop widths, colour contrast, and dark mode.
