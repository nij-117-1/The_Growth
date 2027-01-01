# Everyday Conversations: design

## Layout on desktop

- The page is capped at about 64rem (`max-w-5xl`), with the "← Feel" link and "I need help now" on one row above the heading.
- From `lg`, two columns: the scene card on the left at about 22rem (`minmax(0,22rem)`), sticky to the top of the window, and the conversation on the right, taking the rest of the width.
- The primary action is the reply button ("Start conversation" before the start, "Send" after). It is filled and sits under the reply box.
- After feedback, the four feedback actions sit in one row: "Run it again with this line" is the filled action; "Save this feedback" and "Try it for real: ask me in two days" are outlined; "Start a new conversation" is a ghost button.

## Layout on a phone

- The scene card and the conversation stack in one column. The scene card comes first, so the person sets the scene, then talks.
- The person chips wrap across the width. The reply box takes the full width, with a full-width reply button from `sm` down (`w-full sm:w-auto`).
- The reply box uses 16px text on touch sizes (from the Communicate layout).
- The checkbox row and the "I need help now" summary are at least 44px high (`min-h-11`).

## Patterns and where each appears

- **Scene card** (rounded card with a border): the scene setup before the start, then the scene summary after it. Sticky on desktop.
- **Person chips** (a legend and a row of toggle chips): the scene card only.
- **Worked example** ("Example, not from the AI:"): the empty conversation area. Labelled as not from the AI.
- **Chat bubbles**: the person's lines on the right with the accent fill; the other person's lines on the left in a bordered card. Each has a label ("You" or "<person> (AI)").
- **Turn bar** (a native progress bar with "Turn n of 8"): under the scene summary, during the conversation.
- **Safety note** (an alert box with an accent fill and a ring-coloured border): above the conversation when danger is suspected. Its text is the first thing in the box.
- **Help disclosure** ("I need help now", a closed native disclosure): in the header on every state.
- **Feedback section** (a card with three short parts): after "Finish and get feedback".
- **Inline confirm** for clearing the conversation (a bordered group with a destructive button and an outline button): in the scene card area, only when asked.
- **Two-step delete** (the first press changes the button to "Tap again to delete"): in the saved feedback list.
- **Footer note** (muted, small): the practice line that says the chat is not saved.

## Colour roles

- **Primary action**: "Start conversation", "Send", and "Run it again with this line" (the default button style).
- **Secondary action**: "Save this feedback", "Try it for real: ask me in two days", "Keep it", and "Finish and get feedback" while the conversation is open (outline).
- **Filled finish action**: "Finish and get feedback" once the eighth turn is used (default style).
- **Ghost action**: "Use the example", "Clear and start over", "Start a new conversation", and "I need help now".
- **Destructive**: "Yes, clear it" (destructive style).
- **Accent (the person's own lines and the safety note)**: the accent fill for the person's bubbles and the safety box. These are theme tokens, not colour codes.
- **Muted text**: the example label, the footers, the helper hints, and the "can be wrong" note.
- **AI label**: "(AI)" after the other person's name in each bubble, and "can be wrong" beside "AI feedback".

## Type and spacing the code relies on

- Page heading: `text-xl` on phones, `text-2xl` from `sm`.
- Bubbles and the scene text: `text-sm`; the reply box is `text-base`.
- Section spacing: `space-y-4` in the scene card, `space-y-6` between the header and the two columns.
- Bubbles are at most 85 percent of the width, with long words broken.

## Interaction rules

- **Named confirm before clearing**: "Clear this conversation? Its messages are lost, and any feedback you have not saved." with "Yes, clear it" and "Keep it". This is the "named confirm" from the adopted-design comment. It is an inline group, not the two-tap pattern.
- **Two-step delete** for saved feedback.
- **One primary action per step**: the reply button is the only filled control while the person is writing, except the finish button after the eighth turn.
- **Run it again** moves the suggested line into the reply box and focuses it (`requestAnimationFrame` then `focus`), without sending it. The person sends it.
- **Disabled while busy**: the reply, finish, and feedback actions are disabled while a request runs, and the loading line names the step.
- **Not sent until the person sends it**: "Run it again" and "Use the example" fill the box but do not send.
- **Reduced motion**: no animation was found in `Talk.tsx`. The loading component that it uses was not read.

## Exceptions to the project UI rules (webui/AGENTS.md)

The code header says "Adopted design (design-lab, 2026-12-30)." The stated differences, with the reasons given in the code:

- Two columns on desktop, so the scene stays beside the conversation.
- One primary action per step.
- A worked example in the empty conversation instead of a blank box.
- A turn bar.
- A "Run it again with this line" loop after feedback.
- A named confirm before a conversation is cleared.

The code says the phone layout stacks the same parts in one column. The accessibility and data rules still apply.

## Open questions (design)

- Layout at phone widths was not run.
- Contrast and dark mode were not checked in a browser.
- The sticky scene card on desktop was read from the class names only.
