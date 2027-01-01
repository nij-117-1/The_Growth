# Chat rooms: design

## Layout on desktop

- **List**: one centred column, about 48rem (`max-w-3xl`). The page header is at the top with "New room" on the right. Rooms are cards stacked in a column.
- **New and edit form**: a two-column layout from `lg`. The form fields are in the main column. The "Your room" summary panel sits on the side and is sticky from the top.
- **Room**: the conversation fills the height of the screen. The header sits at the top. On wide screens (`xl`), a side panel lists the people and their models beside the conversation.
- The room's conversation log scrolls; the composer stays at the bottom.

## Layout on a phone

- **List**: one column of cards.
- **Form**: one column. The summary panel becomes fixed at the bottom of the screen so the count stays visible.
- **Room**: one column. The "People" list is a disclosure that starts closed. The buttons in the header wrap.
- **Touch targets**: the back link, the list buttons, and the composer buttons are at least 44px high (`min-h-11` or `h-11`). The header's "Edit" and "Download" buttons are 44px on touch sizes.

## Patterns and where each appears

- **Page header** (shared): the title, the description, and the page action ("New room" on the list, "Edit room" on the edit page).
- **Room card** (list): the title, the topic, the people line, the mode, and the last-updated time. The card is a link.
- **Empty state** (shared): an icon, a title, a short example, and one button.
- **Two-step delete** (shared component with "Delete" and "Confirm delete"): the list's delete control is an icon-only button with an accessible name. The first press arms it.
- **Agent picker**: a search box, a filter row of four choices, and a list of agents with a kind label ("Starter", "Persona", "Agent").
- **Picked agent job fields**: one field per picked agent, with a remove button.
- **Mode choices**: two choice cards with a one-line explanation each.
- **Turn count** control: a number field with a help line.
- **Summary panel**: a short line such as "2 of 6 agents · Router picks the speaker · 3 replies per round".
- **Conversation log**: a labelled list. The person's messages are on the right, other messages on the left. Each agent message carries "· AI-generated" after the name.
- **Round status line**: a small line above the composer, with the reply number while a round runs.
- **Catch-up brief**: a muted section with a heading "Catch-up (written by AI)" and a close button.
- **Help note**: a collapsed details element that explains Send, Next round, and Raise hand.
- **Side panel** (wide screens): the people list, each with its model, and a note on the helper model.

## Colour roles

- **Primary action**: "Send", "Start room", "Save room" (default style).
- **Secondary action**: "Next round", "Raise hand", "Catch me up", "Download", "Edit" (outline or secondary styles).
- **Ghost or link**: "All rooms", "Cancel", "Close".
- **Armed or destructive**: the confirm delete state, the error line (destructive text), and "Stop" while a round runs.
- **Muted**: the AI-generated labels, the notices, the people line, and the help text.
- **Accent**: the person's own message bubbles and the "Your turn" state.

## Type and spacing the code relies on

- Page heading: set by the shared header.
- Room card title: medium weight. Topic and people lines: small, muted, one line (clamped).
- Conversation text: small, with line breaks kept.
- Spacing: `space-y-6` on the list, `space-y-2` in the people list.

## Interaction rules

- **Two-step delete** in the list. Removal also clears the room's messages (the file is emptied).
- **Send** is disabled while a send is running. The draft is kept when a send fails.
- **Ctrl or ⌘ + Enter** sends from the composer.
- **Next round** is disabled with no messages. **Catch me up** is disabled with no messages.
- **Stop** stops the wait for the next reply; a reply already being written on the server is saved and appears after a refresh. The screen says so.
- **Raise hand** does not cut off a reply being written; the round gives the floor to the person after it.
- **Focus**: the form's first invalid problem is shown in the error line; focus is not moved by the code.
- **Busy states**: "Saving..." on the form submit, and a spinner on Send.

## Exceptions to the project UI rules (webui/AGENTS.md)

The room view header says "Adopted design (design-lab, 2026-12-30)." It differs on purpose:

- A round shows "Reply 2 of 3" while it runs, so the person knows how far the round has gone.
- The composer buttons are explained in one collapsed note, not on each button, to keep the composer short.

Other points checked against the rules:

- The two-step delete follows the house style.
- The list and form use the shared header and empty-state parts.

## Open questions (design)

- Layout at phone widths, the side panel, and the sticky summary were not run in a browser.
- Contrast and dark mode were not checked.
- The exact wording of the starter-prompt buttons in an empty room was not quoted.
