# Negotiation: design

## Layout

- Desktop: the chat and the coach panel sit side by side in the board, with the composer under the chat. The set-up form and the progress list are above or beside the board (the exact split was read from the components, not run).
- Phone: stacked. The chat comes first, then the coach panel; the composer stays under the chat.
- Not run in a browser at any width (see open questions in README.md).

## Patterns

- Form: selects with custom entries (`CustomSelectField`), a description box, and examples.
- Example chips: a short list of worked examples that fill the description.
- Chat: a message list with the opponent and the person; the opponent's replies are shown with its speech only.
- Coach panel: reviews of drafts with "what worked", "what to change", and a suggested rewrite.
- Report card: the overall score (0 to 100), six category scores, and the moments.
- Progress list: finished negotiations with the average score.
- Toggle: the "save to account" switch (`SaveToggle`).
- Session list: the picker view with "All sessions" to return.

## Colour roles

- Primary action: the start, send and ask-the-coach buttons.
- Muted text: hints, dates and the note about data.
- Score and category values: the text colour; exact roles were not read.
- Colours are theme tokens in the code read.

## Type and spacing

- Text areas and inputs use the larger text size on phones (through the shared communication layout) to avoid zoom on focus.
- Controls are at least 44 pixels tall on phones and tablets.

## Interaction rules

- Destructive actions: "New negotiation" asks for confirmation when there is work in the current one; "Clear progress list" names how many negotiations and scores will be removed.
- Progressive disclosure: the coach review is beside the chat, not in a separate page, so the person does not leave the talk.
- Keyboard: the shared controls and buttons, with focus rings.
- AI output: the opponent, the coach and the report are AI output. The privacy note about the account save says the outcome text is not sent to the account.
- Reduced motion: no motion is added by these parts.

## Exceptions to the project UI rules (webui/AGENTS.md)

- The file marks an adopted design (design-lab, dated 2026-12-30). The reason given in the code: the empty result is a worked example of the three steps (brief, talk, debrief) with no model call, and the board names the next step under the composer. Layout, settings and the house Send and coach controls are otherwise as before.
