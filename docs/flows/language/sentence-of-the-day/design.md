# Sentence of the Day: design

## Layout

- **Desktop** (from `lg`): the shared explainer shell puts the form in a narrow column (about 380 px) on the left and the result on the right. The seven-day strip and the earlier sentences sit under the form, in the form column (the shell's history slot). The example sentence is shown there too when there are no sentences yet.
- **Phone and tablet**: the form first, then the button, then the result on its own view. "Change options" returns to the form. The example is shown under the form on a first visit because the result view cannot be opened before a sentence exists.
- Buttons are 44 px tall on phones (`h-11`) and 36 px from `md`. On phones, the button row of the result stretches to full width.

## Patterns

- **Card**: the sentence card, with sections divided by a top border.
- **Three stages**: one card that changes content in place (guess, study, say it from memory).
- **Sections**: "Grammar", "Culture and when to say it", "Change one word" as headed blocks.
- **Disclosure**: "Earlier sentences" is a closed native `<details>`; the list inside has a scroll area on desktop.
- **Strip**: seven day columns with labelled markers (said from memory, sentence given, no sentence).
- **Dashed card**: the empty state, with a quote icon and the example.

## Colour roles

- **Primary action**: "Get today's sentence", "Show meaning", "Say it from memory".
- **Outline action**: "Mark as practised", "Save word", "Listen" controls.
- **Ghost action**: "Show the sentence", "Change options".
- **Practised**: a primary check mark and the text "Practised. It counts toward your last 7 days.".
- **Wrong word in recall**: destructive colour with an underline.
- **Notice**: a muted bordered box for the older-sentence message.
- **Muted text**: the AI line, the literal translation, and the section hints.

## Type and spacing

- The sentence: large semibold text (`text-lg`), with the language attribute.
- The natural translation: large medium text (`text-lg`), the literal line smaller and muted.
- Spacing: `space-y-4` between blocks; `space-y-3` inside the sentence card.

## Interaction rules

- No confirm for "Get today's sentence". A saved sentence returns without a call.
- "Mark as practised" is once per sentence; a second press does not move the date.
- The recall check is not saved; "Show the sentence" is the way to see the answer.
- Keyboard: stages, buttons, the recall box and the history are reachable; the result is focused when an earlier sentence is opened.
- Status: the check line and the practised line use `role="status"`; the mark error uses the shared alert pattern.
- Reduced motion: the disclosure chevron does not rotate under `motion-reduce`.

## Exceptions to the project UI rules (`webui/AGENTS.md`)

- The file is marked "Adopted design (design-lab, 2026-12-30)". The comment says it differs on purpose: the recall step ends with a "Mark as practised" action that feeds a "last 7 days" strip, and practised sentences are labelled in the earlier list. The layout, options and AI wording otherwise follow the shared tool shell. Reason given in the code comment.
