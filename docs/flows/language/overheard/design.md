# Overheard: design

## Layout

### On a desktop (1024 px and up)

- Two columns below the page header.
- **Left column** (about 380 px wide): the form. It is sticky, so the "Start listening" row stays visible while the page scrolls. Its height is capped to the space on screen.
- **Right column**: the scene, or the example card before the first scene.
- The header shows the title "Overheard" and the description. The description is shown in full.

### On a phone (below 1024 px)

- Two pages, one at a time.
  1. **Form page**: language pair bar, place chips, "Start listening", and the example card (before the first scene). A "View last result" button appears after the first scene.
  2. **Result page**: a "Change place" button at the top, the scene, the questions, and "Hear another" at the bottom.
- The submit button sticks to the bottom of the screen while the form is longer than the screen.
- The description is cut to two lines, with a "Read more" button when it is longer.
- Touch targets: the place chips, the listen buttons, the option buttons and "Start listening" are at least 44 px tall on phones (`min-h-11`, `h-11`, `h-12`).

### On a tablet and a small laptop (768 px to 1023 px)

- The same page-by-page layout as a phone. Touch targets are smaller from 768 px up (36 px to 40 px), which the project rules allow because they apply to phones only.

## Patterns

- **Chip group** (place chips): one row of rounded, tap-able options in a native group of radio buttons. Used once, for the place. The chosen chip has a primary-coloured border and a light primary background.
- **Card** (progress box, example card, listen card, "What was said" card): a bordered surface with a muted background for the key phrase box. Used for each part of the result.
- **Option list** (question choices): full-width outline buttons that stack. Used once, for the question.
- **Alert** (error above the submit button): a small bordered box with a warning icon. Used by the shared submit row.
- **Status line** (after an answer): a short line with "Correct." or "Not quite...". Used once.
- **Example card** (empty state): a dashed-border card with an icon, a heading, a short text, and a quoted example. Used before the first scene only.
- **Form** (place chips and submit): the form is the page's only input. There is no dialog and no tab.

## Colour roles

These are the roles the code uses, not raw colour values.

- **Primary action**: the "Start listening" and "Hear another" buttons.
- **Selected choice**: the chosen place chip (primary border and light primary background).
- **Correct answer**: the option marked right, with a check icon and a success border.
- **Wrong pick**: the pick marked wrong, with a cross icon and a destructive border.
- **Warning**: the error alert (destructive colour, light destructive background).
- **Muted text**: captions, readings, speaker names, the note under the button, the footer line.
- **Quiet panel**: the key phrase box, the example quote and the progress box use a light muted background.
- **Page surfaces**: cards and the example card use the card colour.
- **Focus**: the chip and buttons show a visible focus ring (ring colour).

## Type and spacing

- The page title uses the shared header style (large, semibold).
- Scene lines: target-language text is large (about 18 px) so it is easy to read. Reading lines and translations are smaller.
- Speaker labels are extra-small muted text.
- The key phrase is medium weight, with its meaning and explanation underneath.
- The form and the result use vertical spacing of about 16 px between items (`space-y-4`). Cards use small padding.
- Text that may be in another script has `dir="auto"` and a `lang` attribute (from the language name). This lets the browser set the reading direction and the speech voice.

## Interaction rules

- **No destructive actions**. Nothing on this page deletes data, so there is no confirm step. The only side effects are saves to learner memory and My Words, which are additive.
- **Listen first**: the words, translation, and key phrase are not in the page until an answer is picked. This is a state change, not a collapsed `<details>` panel, so the words are not shown to screen readers or in the page text before the answer.
- **One answer per question**: after a pick, the option buttons are marked disabled (`aria-disabled`) and show the right and wrong marks.
- **Progressive disclosure**: the "What was said" card and the key phrase appear only after an answer. The description collapses on phones.
- **Keyboard**: the place chips are native radio buttons (arrow keys work). Option buttons are ordinary buttons and can be reached with Tab. The pick is announced by the status line.
- **Screen readers**: the progress box and the status line use `role="status"`. The error alert uses `role="alert"`. The option buttons use `aria-pressed` for the chosen one. The marked options carry hidden text "(correct answer)" or "(your answer, not correct)". The icon-only parts have `aria-hidden`.
- **Reduced motion**: the place chip transition is turned off for reduced motion. The spinner on the submit button spins only when motion is allowed. The phone page scroll uses no animation when reduced motion is set.
- **Stop waiting**: a run can be abandoned on screen. The server work is not cancelled, and the notice says so.
- **Phone focus**: when a run starts on a phone, focus moves to the progress box. When the result page opens, focus moves to it.

## Exceptions to webui/AGENTS.md

The file `webui/src/features/linguistic/overheard/components/OverheardPage.tsx` is marked "Adopted design (design-lab, 2026-12-30)". Under `webui/AGENTS.md`, an adopted design is not failed for its differences, as long as accessibility, input and data, and honesty to the user still apply. Its own marker lists these differences, and the reason is given there or in the code.

- **Place picker as chips, not a dropdown.** Every place is visible at once. The rule "collapse long secondary content" is not followed for this control. Reason (from the marker): one tap picks a place. The chips are native radio buttons, so keyboard and screen-reader behaviour is kept.
- **"Hear another" appears twice** (at the end of the result and on the form). The rule "keep one primary action per view" is not followed exactly. Reason (from the marker): the button is at the end of the answer, where the learner finishes reading. The marker gives no reason for this. In code, both buttons are disabled while a run is in progress or when no pair is chosen (`anotherDisabled` in `OverheardPlayer.tsx`).
- **Visit tally above the result.** Not a rule in `AGENTS.md`, so it is listed for completeness. It is not saved and resets on reload (`tally.ts` comment: "Pure: no storage"). The marker gives no other reason.
- **Success state has no copy or download.** The rule lists "copy, download, regenerate, save" as examples. This page offers "Hear another" (regenerate) and "Save word" (save). The code has no copy or download control for this page, and no reason is given in the code.
- **Loading names the activity, not the steps.** The rule asks for the step to be named. The progress box reads "Preparing something to overhear…" and there is only one step, so no step list is shown. The form stays on screen, which the rule requires.
- **No `<details>` element.** The rule suggests native `<details>` for expandable parts. The answer reveal is a state change instead, because the words must stay out of the page until the learner answers (comment at the top of `OverheardPlayer.tsx`: "Listen first: the words stay hidden until the question is answered.").

Data-rule differences from `AGENTS.md` (the answer check in the browser, and the owner check that does not call `validateIdentity()`) are not design exceptions. They are recorded in the README open questions and in `architecture.md`.

Not checked, so not marked as exceptions: desktop layout at 1366 by 768 and 1920 wide, phone layout at real widths, dark mode and contrast, and the keyboard order on a real page.
