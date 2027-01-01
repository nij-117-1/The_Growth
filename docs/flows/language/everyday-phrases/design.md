# Everyday Phrases: design

## Layout

- **Desktop** (from `lg`): two columns. The place list is a fixed 300 px column on the left; the place view fills the rest. Page width is capped at about 1152 px (`max-w-6xl`).
- **Phone and tablet** (below `lg`): two separate views. The list is shown alone until a place is opened; then the place view is shown alone, with an "All places" button at the top to go back.
- The heading is hidden on small screens while a place is open, to keep the set on screen.
- Buttons are 44 px tall on phones and 36 px from `md`.

## Patterns

- **List**: a numbered-style ordered list of bordered rows, each a link. The open place is outlined in primary.
- **Progress line**: a text line and a thin bar above the list.
- **Card-like sections**: each set section is a bordered block with a title.
- **Disclosure**: "Words" and "Signs and labels" are native `<details>` blocks that show the count and "Show" / "Hide".
- **Quiz**: a bordered section with a question, a play control or text, and a two-column grid of four choice buttons (one column on phones).
- **Next stop box**: a muted box with the next place and one button.
- **Dashed empty card**: the empty place area.

## Colour roles

- **Primary action**: "Start the check", "Start with {place}", "Go to {title}".
- **Done mark**: success colour check with "Practised".
- **Correct choice**: success border and light success background, with a check.
- **Wrong choice**: destructive border and light destructive background, with a cross.
- **Active place**: primary border and a light primary background in the list.
- **Progress bar**: primary fill on a muted track.
- **Muted text**: the AI notice, readings, counts, and section hints.
- **Manners box**: muted background with a bold "Manners:" label.

## Type and spacing

- Place title: extra-large bold (`text-xl`, and `text-2xl` from `sm` in the header).
- Target-language lines: large text (`text-lg`), or `text-2xl` in the quiz.
- Readings and meanings: small text.
- Section titles: semibold.
- Spacing: `space-y-4` between blocks; `space-y-1` between the list rows' texts.

## Interaction rules

- No confirm for "Make a fresh set": the old set is replaced. This is a generated set, not learner data. Noted as a design choice (not an exception).
- Quiz answers are final: after a choice, the buttons are disabled for that question.
- Long sections are collapsed by default (words and signs), so the page stays short.
- Keyboard: list rows, section toggles, choices and buttons are reachable; focus rings are shown.
- The quiz's choices are in a group labelled "Meanings".
- Status lines use `role="status"` (the result line); errors use `role="alert"`.
- Icon-only controls are labelled; the listen control on the "hear" questions says "Play line".
- Reduced motion: the progress bar animates only when motion is allowed (`motion-safe`).

## Exceptions to the project UI rules (`webui/AGENTS.md`)

- The file is marked "Adopted design (design-lab, 2026-12-30)". The comment says it differs on purpose: a "next stop" is suggested in the empty state and after each check, a progress line sits above the places, and each reply shows what to say back; words and signs are collapsed on the place. Reason given in the code comment.
- The "Words" and "Signs and labels" sections start closed, showing their count. Reason given in code: the page stays short until the learner opens them.
