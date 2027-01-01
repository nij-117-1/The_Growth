# Real situations: design

## Layout on desktop

- The library uses a two-column grid from `lg`: the main column (flexible) for the path line, the field choice, the moment cards and the team cards; the side column (about 20rem) for the saved feedback list. Both columns start at the top.
- The page is capped at about 64rem (`max-w-5xl`) in the library. The practice view is narrower, at about 48rem (`max-w-3xl`).
- The moment cards are in a two-column grid from `sm`. The own-situation card spans both columns.
- In practice, the primary action is "Send" (filled) and "Finish and get feedback" is the outline action beside it. When the conversation is full, "Get feedback" is the filled action.

## Layout on a phone

- One column. The library order is: the resume card, the path line, the field choice, the moment cards (one per row), the team cards, the footer, and then the saved list.
- Practice on a phone: the back button, the title and goal, the safety box, the conversation, the reply box, and the actions stacked. The reply button and the finish button are full width below `sm`.
- The field choice chips wrap across the width.
- Touch targets: the back button, the start and send buttons, the reply and field controls, and the resume button are 44px high (`h-11`). The resume button is full width below `sm`.
- The reply box uses 16px text on touch sizes (from the Communicate layout).

## Patterns and where each appears

- **Cards with a border and a hover fill**: the moment cards and the own-situation card, in the library. They show a chevron (or a pen for the own card) and are buttons.
- **Chips** (a legend and a row of toggle chips): the field choice.
- **Resume card** ("Where you left off"): the top of the library, when there is saved feedback.
- **Saved feedback list**: a card with a heading, the saved items, and an empty state with a real example.
- **Note box** (primary tint with a border): "Last time, one thing to change" in practice.
- **Muted safety box**: the field's safety text, above the conversation in practice.
- **Chat bubbles**: the person's lines on the right with the accent fill; the other person's lines on the left in a bordered card. Each has a label ("You", or the role with "(practice)" or "(AI)").
- **Safety note** (alert box): above the reply form when danger is suspected.
- **Feedback card**: with "written by AI, can be wrong" beside its heading.
- **Copy button** with a short "Copied" state and a screen-reader status.
- **Two-step controls**: "All situations" (to leave a chat) and "Delete" (for a saved item).

## Colour roles

- **Primary action**: "Send", "Start practice", "Get feedback" (when full), "Practise this again", and "Practise again" (default style).
- **Secondary action**: "Finish and get feedback" (outline), "Choose another situation" (outline).
- **Ghost action**: "All situations" (as the code sets `variant="ghost"` when not armed).
- **Armed or destructive**: the "Tap again to leave and lose this chat" and "Tap again to delete" states use the destructive style.
- **Accent**: the person's own lines in practice (accent fill), and the hover fill on cards.
- **Primary tint**: the "Last time" note and the "Where you left off" card.
- **Muted**: the safety box, the footers, the AI label, and the helper lines.
- **AI label**: "written by AI, can be wrong" and "Written by AI. It can be wrong.". Both are muted text.

## Type and spacing the code relies on

- Page heading: `text-2xl` with bold tight tracking (the shared header sets the size).
- Practice title: `text-2xl`, bold. Goal line: `text-sm`, muted.
- Bubbles: `text-sm`, with long words broken and line breaks kept. They are at most 85 percent of the width.
- Spacing: `space-y-5` in the library, `space-y-4` in practice, `space-y-2` in the reply form.

## Interaction rules

- **Two-step leave**: a chat with messages but no feedback asks before "All situations" leaves it. The first press arms "Tap again to leave and lose this chat". Leaving the armed state when the button loses focus (`onBlur`) cancels the arm.
- **Two-step delete** for saved feedback.
- **Focus management**: the practice title is focused when the view opens; the feedback heading is focused when feedback arrives.
- **Keyboard**: Ctrl or ⌘ + Enter sends the reply.
- **Disabled while busy**: the reply box is read-only and the buttons are disabled while a request runs. The loading line names the step.
- **Not sent until the person sends it**: the draft is only sent by the person.

## Exceptions to the project UI rules (webui/AGENTS.md)

The code header (`Situations.tsx`) says "Adopted design (design-lab, 2026-12-30)." It gives these differences and reasons:

- The newest saved feedback sits first as "Where you left off", with one tap to practise that moment again.
- The last change to make is carried into the brief as "Last time, one thing to change".
- Saved feedback has a count, a real example when empty, and a copy button for the better line.
- The title uses the shared page header.

Other points checked against the rules:

- The library's two-step leave and delete follow the two-tap house style.
- The moment cards are buttons with a visible hover and focus ring.

## Open questions (design)

- Layout at phone widths was not run.
- Contrast and dark mode were not checked in a browser.
- Whether the saved list has a count (the adopted design says it does) was not confirmed on screen.
