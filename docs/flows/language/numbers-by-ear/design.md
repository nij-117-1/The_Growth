# Numbers by Ear: design

How the page is laid out and how it behaves. The project rules are in `webui/AGENTS.md`. Differences from those rules are listed under Exceptions at the end.

## Layout

**On desktop (1366 by 768 and wider)**

- The page is a single column capped at a maximum width (`max-w-5xl`, centred).
- Header at the top: the title and the one-line intro.
- Below the pair bar, two columns from the large breakpoint up:
  - Left: the five mode buttons in a row, then the drill card.
  - Right: the reference panel.
- The primary action in the drill is **Check** (question) or **Start listening** (start card). The reference's primary action is **Show the reference**.

**On a phone**

- One column. The reference panel sits under the drill.
- Mode buttons wrap onto more than one line.
- Buttons are 44 pixels tall (`h-11`) below the medium breakpoint, and 36 pixels (`md:h-9`) from the medium breakpoint up.
- The answer box is 44 pixels tall and at most 20rem wide (`max-w-xs`). The date fields use fixed widths of 6rem (day) and 7rem (year).

Not checked by running the app: exact positions at these sizes, and any overlap. Assessment is from reading the class names in the source.

## Patterns

- **Card**: the drill and the reference are each a bordered card with a card background and padding (`rounded-lg border border-border bg-card p-4`).
- **Segmented button group**: the five modes. The chosen one is a filled button, the others are outlined. Each has `aria-pressed`. This is a group of toggle buttons, not a tab control, so it has no arrow-key behaviour.
- **Form**: one text box (or three fields for dates) and a **Check** button. The box is focused when a new question starts.
- **Progress strip**: five small bars in a row, one per question, with colour showing right, not right, the current question and not yet asked.
- **Result block**: one line with "Right." or "Not quite." and the right answer in large type. It sits in a live region.
- **Collapsible panel**: the review of misses and each reference section use the native `<details>` element.
- **Alert**: a bordered box with a message for an unavailable voice or a missing language tag. It uses the `alert` role.

## Colour roles

Colours are named by role. The code uses theme tokens, not raw colour values.

- **Primary action**: the filled button (Check, Start listening, Next, Another round, and the "Choose a pair" button in the pair bar).
- **Secondary action**: the outlined button (Play again, Hear the example, Hear, Show the reference, Regenerate, and the mode buttons that are not chosen).
- **Quiet action**: the ghost button (Slower, and the Listen buttons in the reference).
- **Right result**: the success role, for the "Right." text and for the right-answer bar.
- **Miss**: the destructive role, for "Not quite.", the not-right bar, and the reference error text.
- **Current question**: the primary role on the progress bar.
- **Not yet asked**: the muted role on the progress bar.
- **Muted text**: hints, "You typed ..." lines, the AI note under the reference, the "Type your answer to check it." note.
- **Background for the example line**: a muted, half-strength background behind the start card example row.
- **Focus ring**: the ring role, on the select and on custom-styled controls. The default button and input components apply their own focus style; not checked here.

## Type and spacing the code relies on

- **Page title**: extra-large, bold, tight tracking on small screens. It becomes larger from the small breakpoint up.
- **Intro and body**: small text. Card text is small.
- **Hints and notes**: extra-small muted text.
- **Right or not-right answer**: large text (`text-lg`) for the written form of the answer, in a span with `lang` set to the target language and `dir="auto"` (for right-to-left scripts).
- **Numbers in the reference**: tabular figures (`tabular-nums`) so digits line up.
- **Spacing**: vertical gaps of 3 or 4 units between blocks, 2 units inside the result block, 1.5 units between progress bars.

## Interaction rules

- **Destructive actions**: none. The page deletes nothing. No confirm or undo is needed.
- **Irreversible actions**: a checked answer cannot be changed. The input becomes read-only after **Check**.
- **Progressive disclosure**:
  - The review of misses is collapsed until opened.
  - Each reference section is collapsed, except the first, which opens by default.
- **Keyboard**:
  - The answer box receives focus when a question starts.
  - **Next** receives focus when it appears.
  - Pressing Enter in the answer box runs **Check** (the answer is a form).
  - **Check** is disabled until the answer is complete, and its note says why.
- **Screen readers**:
  - Icon-only controls have names: "Read {digits} aloud", "Stop reading {digits}", "Hear {the right answer}" and "Hear the example: {sample}".
  - Buttons with icons also show visible text: Play again, Hear the example, Hear, Listen.
  - The progress strip has a label and each step is named ("Question {n}: right", and so on).
  - The result block is a status region, so the result is read out.
  - Errors use the alert role.
- **Reduced motion**: the reference's loading spinner only turns when reduced motion is not asked for. The drill has no other animation in the files read.
- **Sound**: the browser speaks the question when it appears and when a miss is checked. No sound is played unless the learner presses a button or checks an answer.
- **Language and direction**: the spoken and written target-language text is marked with its language tag and `dir="auto"`.

## Exceptions to webui/AGENTS.md

Each exception is listed with the reason the code gives, or "no reason given in code".

1. **Adopted design (allowed by AGENTS.md)**: `NumbersPage.tsx` opens with an "Adopted design" comment (design-lab, 2026-12-30). Its differences from the rules are: a five-step progress strip, a start card with a real spoken example, a miss that replays the right answer slowly, and a round that ends with a review of the misses. The comment gives these as intentional. They are allowed for adopted designs.
2. **Reference success has one action, not several**: AGENTS.md asks for copy, download, regenerate and save after success. The reference offers only **Regenerate**. No reason given in code.
3. **Reference loading does not name the step**: AGENTS.md asks for loading to name the step. The reference shows only "Writing…". No reason given in code.
4. **Mode buttons are toggles, not tabs**: they use `aria-pressed` and do not follow the tab pattern. Reason: not given in code. This is a choice of control type, and it meets the keyboard rule because each button is reachable.
5. **Touch target on desktop for the reference's Listen control**: the control is 44 pixels tall below the large breakpoint and 32 pixels from the large breakpoint up (`h-11 sm:h-11 lg:h-8` in `ListenButton.tsx`). AGENTS.md asks for 44 pixels on phones, which is met. On desktop, 32 pixels is below the 44-pixel guideline but above the 24-pixel WCAG minimum. No reason given in code.

No other exceptions were found in the files read. No raw colour codes were found in the numbers files. The page uses the theme tokens named above.
