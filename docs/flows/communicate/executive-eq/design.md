# Executive EQ Simulator: design

## Layout on desktop

- The setup view is one column, capped at about 42rem (`max-w-2xl`), with the example card on top, then the form card.
- The meeting view is capped at about 72rem (`max-w-6xl`). On a wide window the scene card sits beside the conversation. Below both: the coach panel and the debrief panel.
- The primary action of the meeting is "Say it". "Ask coach" is the secondary action (outline style). "I’m stuck" is a ghost button.

## Layout on a phone

- The setup view stacks every field in one column. The "Start the meeting" button is sticky at the bottom of the screen (`max-lg:sticky max-lg:bottom-0`), with safe-area padding, so it stays reachable while the fields scroll.
- The meeting view stacks: header, grade strip, scene (collapsed into disclosures), conversation, reply box and its three buttons, then the coach panel and the debrief.
- Touch targets: buttons and select triggers are 44px high below the `lg` breakpoint (`max-lg:h-11`, `max-lg:h-12`). Text fields use 16px text on touch sizes (`text-base` in the layout).
- The conversation area has a maximum height of `calc(100svh - 22rem)` with its own scroll, so the reply box stays on screen.

## Patterns and where each appears

- **Example card** (muted background, small border): on the setup view, always. Also an empty-state example inside the coach panel.
- **Form card** with grouped fields: the setup view only.
- **Disclosure** (the shared `Disclosure` component): "Your role and industry", "Scene and stakes", "Spoiler: their hidden motive", and "Why this grade".
- **Conversation transcript**: rendered by the shared practice chat transcript (`PracticeChatMessage` type). Its bubble styling was not read in this pass.
- **Grade chips** (`GradeTrail`): a row of small chips, oldest first, in an ordered list with an accessible name.
- **Alert box** (`role="alert"`): errors from the setup view, and the coach, NPC and hint errors.
- **Live regions** (`role="status"`): "Setting the scene.", "Waiting for their reply.", and "Transcript copied.".

## Colour roles

- **Primary action**: the start button and "Say it" (primary fill).
- **Secondary action**: "Ask coach" (outline).
- **Ghost action**: "I’m stuck", "Copy transcript", "Stop waiting", "Clear history".
- **Warning or destructive**: the error box (destructive text on a light destructive tint). No colour is used for the confirm dialogs, which are the browser's own.
- **AI label**: primary text on the suggested reply line ("Suggested reply · AI-generated · not sent"). AI-generated text is marked in the header badge and in the coach panel title.
- **Muted text**: notes, the footer, the progress captions, and the example label.
- **Example review**: muted text with a muted background, to show it is not real output.

## Type and spacing the code relies on

- Page heading: `text-xl` on phones, `text-2xl` from `sm`. Bold, tight tracking.
- Body copy: `text-sm`. Small notes: `text-xs`.
- Cards: the default card padding is removed on the meeting view so the conversation starts at the top (`max-lg:overflow-visible` and `p-4 sm:p-5` on the setup card).
- Spacing: `space-y-4` between setup sections, `space-y-3` in the meeting board.

## Interaction rules

- **Destructive actions**: "Discard this simulation", "New meeting" (when there is work), "Clear history", and turning off the account toggle each ask first. They use the browser's `window.confirm`, and each message names the thing that will be lost. This is not the two-tap pattern (see exceptions).
- **Replacing the draft** with a suggestion asks first when the draft is not empty.
- **Progressive disclosure**: the NPC's hidden motive is closed by default, because reading it from the subtext is the exercise.
- **Stop waiting**: every slow call has a stop control. The server call itself keeps running, and the copy says "Your draft is kept."
- **Keyboard**: every control is a native button or field. The reply box has the accessible name "Your reply".
- **Reduced motion**: the loading spinner uses `motion-safe:animate-spin`. The scroll to the top after a new meeting uses `window.scrollTo`, without a smooth option.

## Exceptions to the project UI rules (webui/AGENTS.md)

The page header comment says it is an adopted design (design-lab, 2026-12-30). These differences are on purpose, and the code gives this reason in its comments:

- The coach grades sit in a strip under the meeting title, so progress can be seen without opening the panel below.
- The coach panel's empty state shows a fixed example review, labelled "Example of a review (not AI output)".
- The coach's loading and error states use the shared state blocks.
- Cards drop their default padding, so the conversation starts at the top.

Other differences from `webui/AGENTS.md`, found by reading the code (no reason is given in the code for these):

- Destructive actions use `window.confirm`, not the two-tap pattern in `DraftStatus`. The AGENTS rule allows "a confirm that names the object", and each message names what will be lost, so this is a style difference, not a missing confirm.
## Open questions (design)

- Layout at phone widths was not run. The rules above come from reading the class names.
- Contrast and dark mode were not checked in a browser.
