# Idea Gym: design

The file `webui/src/features/gym/create/components/IdeaGym.tsx` is marked "Adopted design (design-lab, 2026-12-30)". The differences from the project UI rules are listed at the end.

## Layout

**Desktop (wide container, 4xl container query, about 56 rem)**

- Two columns (main column, then a 20 rem side column), set by the shared feature-page frame (`webui/src/features/common/components/feature-page.tsx`). The main column holds the current step. The side column ("If you run dry") holds the past rounds (setup step only) and the nudges.
- The side column is hidden on the pick step, so the choice of idea has the full width.
- The header (title and blurb) sits across the top, with a back link above the title.

**Phone**

- One column. The side column appears below the main column.
- The setup buttons wrap. "Start" is full width on phones and right-aligned on wider screens, beside the timer.
- The timer choices wrap onto a second line when needed.

**Tablet and landscape phone**

- The shared Create layout raises text boxes, selects, and buttons to 44 px tall, and text to 16 px, for this width range. See `webui/src/app/(authenticated)/create/layout.tsx`.

## Patterns

- **Card:** the question card on setup; the history panel; the nudges box.
- **Form:** the add-idea row (text box and "Add" button side by side); the question box (a textarea).
- **List:** the list of ideas, each a bordered row with a remove button on the right; the history list.
- **Radio list (choice):** the pick step shows the ideas as radio options in a scrolling box (maximum height 18 rem). The timer choices are radio chips.
- **Dialog:** none. Confirmation is a second tap on the button.
- **Tab:** none.
- **Disclosure:** "More details (optional)" on the pick step, and the save panel's parts.
- **Empty state:** a box with an icon, title, text, and one button (for the list and past-rounds empty states).

## Colour roles

- **Primary action:** "Start", "Pick my best", and "Get AI feedback" (filled button).
- **Secondary action:** "Add", "Another question", "New question with AI", "Save only", "Add to Try it this week" (outlined button).
- **Link action:** "Undo", "Put my last question back", "Use this question again" (text link style).
- **Warning or error:** error notes and the failure alert text.
- **Muted text:** hints, the AI note, counts, and the nudges.
- **Selected state:** the chosen timer and chosen idea use the primary border and accent background.

## Type and spacing

- Heading: the screen title uses the page heading size. Panel headings are semibold.
- The question in the list step sits in a bordered card with medium weight, so it reads as the prompt.
- The timer and the count use tabular numbers, so they do not shift as they change.
- Gaps: 4 units between the main blocks, 2 units between the buttons in a row.

## Interaction rules

- **Destructive action:** on an unsaved round, "Start a new round" asks for a second tap ("Tap again to clear this round"). A saved round clears at once, because the work is already saved.
- **Undo:** removing an idea shows "Removed “…”." and an "Undo" link. The link stays until the person taps it or starts a new round.
- **Progressive disclosure:** past rounds, "More details", and the AI feedback parts are shown on demand or in the order they come.
- **Keyboard:** the list's add box has the focus on entry (autofocus). Pressing Enter adds the idea. The "Which one do you like best?" heading takes focus when the pick step opens.
- **Screen readers:** the timer has the timer role with a label ("Time left"). The status line uses the status role. Errors use the alert role. Remove buttons have a label that names the idea.
- **Reduced motion:** the spinner in the save panel stops spinning when reduced motion is set.
- **Input safety:** text boxes have length limits that match the stored limits. A full list keeps the typed text in the box so nothing is lost.
- **AI labels:** AI-written questions show "Written by AI. Edit it if you like." and feedback shows "AI feedback" with "can be wrong".

## Exceptions to the project UI rules (`webui/AGENTS.md`)

The file's own comment lists these differences, on purpose:

- **One question card with the timer and one Start button beside it.** The rules ask for a desktop-first layout with one primary action per view. The setup step has one primary action, "Start".
- **Past rounds beside the setup**, so progress is visible before the first idea.
- **An empty list offers a tap-to-fill example** (it does not add an idea).
- **The AI question has a named loading step and a retry.**
- **The optional count is folded under "More details".**

Other points:

- The side column is hidden on the pick step (not part of the rules, but it keeps the choice uncluttered).
