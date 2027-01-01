# Flattery Trainer: design

## Layout on desktop

- The page is capped at about 48rem (`max-w-3xl`) for the header, loading, and setup views. During the conversation and the report, it widens to about 80rem (`max-w-7xl`).
- Conversation view: two columns from `lg`. The chat is on the left (flexible width). The side column (24rem) holds "What you noticed" before coaching and the report after it. The side column starts at the top of the row.
- The primary action of the conversation is Send. "Finish and get coaching" is an outline button until six lines are used, then it becomes the filled primary action.
- The report's retry actions sit together under the report. "Try again with this line" is filled; "Start the moment fresh" is outlined.

## Layout on a phone

- One column. Before coaching, "What you noticed" comes first and the chat follows. After coaching, the chat comes first and the report follows (the side column gets `order-last`).
- The Send button is a square icon button of 44px (`size-11`), beside the line box.
- The report card stacks its score, parts, and sections. The score parts are a definition list.

## Patterns and where each appears

- **Choice groups** (a legend and a row of toggle buttons): the setup view. The chosen option is filled; the others are outlined.
- **Optional text area with a helper line**: the real-moment box in setup.
- **Scene card** ("What you noticed"): the side column during the conversation. It lists the details worth praising as a bulleted list.
- **Chat bubbles**: the person's lines on the right in the primary fill; the other person's lines on the left in the muted fill. Each bubble has a hidden label ("You" or the other person's name) for screen readers.
- **Report card**: the score at the top, then the four parts in a definition list, then the sections.
- **Disclosure** for the private thoughts ("What {name} was thinking"), closed by default.
- **Two-step button** ("New moment"): the first press arms it and the text changes to "Tap again to discard this one". This is the house two-tap pattern.
- **Error box** with a retry and "Your conversation is kept.".
- **Live regions**: the waiting messages, "Setting the scene." for the setup, and the loading status.

## Colour roles

- **Primary action**: Send, "Start the conversation", "Try again with this line", and (when six lines are used) "Finish and get coaching".
- **Secondary action**: "Finish and get coaching" while the line box is open, and "Start the moment fresh" (outline).
- **Destructive (armed)**: the two-step "New moment" button shows its armed state with the destructive style (the shared two-tap button).
- **Highlight**: the stronger line box uses a muted fill and a border.
- **Muted text**: the score caption, the lines-left hint, the wait notes, and the AI notice.
- **AI label**: the AI notice at the foot of the report is muted text.

## Type and spacing the code relies on

- Page heading: `text-xl` on phones, `text-2xl` from `sm`.
- The report score: `text-2xl`, bold, with the "/ 10" suffix in small muted text.
- Chat bubbles: `text-sm`, with long words wrapped and line breaks kept.
- Spacing: `space-y-4` between the main blocks.

## Interaction rules

- **Two-step for discard**: "New moment" needs two presses. The text shows what the second press does.
- **Focus management**: after coaching arrives, focus moves to the report. After "Try again with this line", focus moves to the line box. The focus move is made only for changes made on screen, never on a page reload.
- **Limits are shown**: "{n} lines left" tells the person how many turns remain.
- **Disabled while busy**: the Send button is disabled while a reply or coaching is running, and Send does nothing when the line box is empty. The report buttons are not shown while coaching runs.
- **Stop waiting**: the shared waiting control is not shown on this page. A failed request shows the error with a retry.
- **Progressive disclosure**: the private thoughts are closed until the person opens them, after coaching.

## Exceptions to the project UI rules (webui/AGENTS.md)

- No adopted-design comment is present in the files read. The rules apply as written, with these checks:
  - "Stop waiting" is not offered on this page. The waiting state is a text message only. The rule asks for a clear waiting state and keeping the input visible, which the page does (the box is kept and its text is not lost). Whether a stop control is needed was not decided in the code.
  - The report's retry buttons use the word "Try again" where the rule asks for "regenerate" or "correct". The retry starts a new conversation, so the word fits the action; this was judged by reading.

## Open questions (design)

- Layout at phone widths was not run.
- Contrast and dark mode were not checked in a browser.
- The keyboard behaviour of the chat box was not tested.
