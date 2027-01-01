# Word of the Day: design

## Layout

- **Desktop** (from `lg`): the shared explainer shell puts the form in a narrow column (about 380 px) on the left and the result on the right. The seven-day strip and the sample word sit under the form, in the form column (the shell's history slot).
- **Phone and tablet**: the form first, then a button, then the result on its own view. "Back to choices" returns to the form. The result page cannot be opened on a first visit below `lg`, so the sample word is shown under the form.
- Buttons are 44 px tall on phones (`h-11`) and 36 px from `md`.

## Patterns

- **Disclosure**: the options are a closed native `<details>` so the main button sits right under the language pair.
- **Card**: the word card (header, meaning, how to say it, example, details, actions) and the practice card.
- **Collapsed sections**: four `<details>` rows inside one bordered list for the word's parts.
- **Strip**: seven day columns with a check or a day number, labelled for screen readers.
- **Past words**: a closed disclosure with a list of rows and an "Open" button on each.
- **Example card**: a dashed card marked "Example, not today's word".

## Colour roles

- **Primary action**: "Show today's word".
- **Outline action**: "Check my sentence", "Open", "Save word" (ghost/outline).
- **Notice**: a muted bordered box for the older-word or other-language message.
- **Day learned**: primary fill with a check in the strip; other days muted.
- **Verdict**: plain text, with the verdict word in semibold.
- **Muted text**: the note, the AI line, readings and dates.

## Type and spacing

- The word: very large bold heading (`text-4xl`, tight tracking), with the language attribute.
- Translation: large medium-weight text; reading: muted text.
- Example: large blockquote with a muted caption for its translation.
- Spacing: `space-y-4` between cards.

## Interaction rules

- No confirm for "Show today's word"; a saved word returns without a new call.
- The word is not changed by later option changes; options apply to the next request only.
- Keyboard: disclosures and buttons are reachable; the strip has a label; the result is focused when opened from the past words.
- Status text uses `role="status"` (the older-word notice). Errors use the shared alert pattern.
- Draft status control (save, reset, clear) for the form, from the shared component.
- Reduced motion: the disclosure chevron does not rotate under `motion-reduce`.

## Exceptions to the project UI rules (`webui/AGENTS.md`)

- The file is marked "Adopted design (design-lab, 2026-12-30)". The comment says it differs on purpose: the options are a closed native disclosure so the main button sits right under the language pair on phones; a "Last 7 days" strip shows the days with a word; the empty state shows a sample word instead of one sentence. Reason given in the code comment.
- The empty state on a phone first visit shows the sample word below the form, not in the result view. Reason given in code: the result page cannot be opened before a word exists.
