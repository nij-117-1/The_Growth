# Idea Mixer: design

The file `webui/src/features/gym/create/components/Mixer.tsx` is marked "Adopted design (design-lab, 2026-12-30)". The differences from the project UI rules are listed at the end.

## Layout

**Desktop (wide container, 4xl container query, about 56 rem)**

- Two columns from the shared feature-page frame (`webui/src/features/common/components/feature-page.tsx`): the main column (pair panel and idea box) and a 20 rem side column ("Save, next steps and saved mixes").
- Inside the main column, the two word boxes sit side by side from the `sm` breakpoint (about 640 px), with a "+" between them.

**Phone**

- One column. The two word boxes stack, each with its refresh button beside it. The side column moves below the idea box.
- The two main pair buttons are stacked, then side by side from `sm`.

**Tablet and landscape phone**

- The shared Create layout raises the word boxes, the idea box text, and the buttons to 44 px tall, and text to 16 px. See `webui/src/app/(authenticated)/create/layout.tsx`.

## Patterns

- **Form:** the two word boxes (text inputs) and the idea box (textarea).
- **Card:** the pair panel is one bordered card; the saved-mixes disclosure is a bordered card.
- **Disclosure:** "Your saved mixes" is a native details element, collapsed by default.
- **List:** saved mixes are an ordered list of small bordered items (task line in muted text, idea below).
- **Save panel:** the two save buttons, a status line, the error line, the feedback block, and the link to saved work.
- **Empty state:** the idea box shows a worked example instead of a separate empty-state box.
- **Status line:** a spinner line during the AI pair request. Announced to screen readers when a new pair is made (the announce text is read out, the words are not read on each keystroke).
- **Dialog:** none.
- **Tab:** none.

## Colour roles

- **Primary action:** "Mix two new things" and "Get AI feedback" (filled).
- **Secondary action:** "Ask AI for two things", "Save only", "Add to Try it this week" (outlined).
- **Link action:** "Put my last pair back" (text link), "See saved work".
- **Icon buttons:** refresh buttons beside each word (ghost style).
- **Error:** destructive text for the AI and save errors.
- **Muted text:** the task line in the saved list, hints, AI notes, and the "Written by AI" note.
- **Pending:** the spinner is in the muted text colour.

## Type and spacing

- The word boxes use larger, semibold text, so the pair reads as the main thing on the screen.
- Labels above the boxes use medium weight at the body size.
- Gaps: 4 units between the pair panel parts; 2 units between the save buttons and their notes.
- Tabular figures are not used (no counts shift on this screen).

## Interaction rules

- **Undo without confirmation:** a refresh, a spin, and an AI pair each store the last pair and idea, and offer "Put my last pair back". No second tap is needed, because undo is one tap away.
- **Clear on change:** a change to a word or a new pair clears the saved link, so a new record is made rather than overwriting the last one.
- **Keep text on failure:** the words and the idea stay on failure.
- **Keyboard:** every control has a focus ring. Refresh buttons have labels.
- **Screen readers:** the pending line has the status role, the errors have the alert role, and a hidden status line announces a new pair ("New pair: A and B.").
- **Reduced motion:** the spinner stops spinning when reduced motion is set.
- **AI labels:** "Written by AI" after an AI pair; "AI feedback" with "can be wrong" on feedback.

## Exceptions to the project UI rules (`webui/AGENTS.md`)

The file's comment lists these differences, on purpose:

- **One filled "Mix two new things" action.** "Ask AI for two things" is the secondary choice, with its data note beside it.
- **The two words sit side by side** with a "+" on wide screens.
- **The empty idea box shows a worked example.**
- **Save and try actions come before the saved-mixes list**, and the list is collapsed.

Other points:

- The side column is on the right on desktop and below the main column on phones. The rules ask for the secondary panels beside the main content, which this follows on desktop.
