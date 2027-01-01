# Boxing Coach: design

## Layout on desktop

- A centred column up to `max-w-6xl`.
- Top to bottom: the header, the safety note, the next-step card, then today's session (plan or check-in, with the completion form under it). On large screens the page uses two columns: a main column (`minmax(0,1fr)`) and a 22 rem side column for the technique path.
- The technique path is an aside with stages folded; only the stage with the next technique is open.

## Layout on a phone

- One column. The technique path drops below today's session.
- The pain choices are three equal columns; the minutes are four equal columns.
- Buttons are full width; inputs are at least 44 px tall.
- The page has no side padding at the smallest size (`max-sm:p-0`), so cards run to the screen edge.

## Patterns

- **Notice**: the safety note (a bordered note region, always shown).
- **Card**: the next-step card; the plan's blocks.
- **Choice group**: pain choices and minutes, as radio-style labels.
- **Stage list**: folded stages with counts; the open stage shows its techniques.
- **Status words**: Locked, Ready, Drilling, Passed, shown as text.
- **Progress bar**: in the next-step card.
- **Badge**: "AI-generated" or "Basic plan" on the plan.

## Colour roles

- **Primary action**: Make today's session, I did it, Make a different session.
- **Secondary action**: I passed this (outline), Undo pass.
- **Warning**: the sharp-pain and red-flag messages (the error style), with the doctor or emergency advice.
- **Muted text**: the notes, self-check lines, and hints.
- **Status**: the badge for the plan source.

Raw colours are not recorded here.

## Type and spacing

- Heading: bold, smaller on phones.
- The safety note is normal body text in a muted panel, so it is readable without colour.
- Block instructions are short lists.

## Interaction rules

- **Destructive actions**: removing today's session is the only removal. It is not confirmed by a second tap; it is shown only with sharp pain, with the words "Remove today's session and rest".
- **Undo**: a pass can be undone ("Undo pass"). Completed sessions cannot be undone; a new check-in makes a new plan.
- **Progressive disclosure**: stages fold; only the stage with the next technique is open. Technique details open inside each item.
- **Safety first**: the safety note is always on screen. Sharp pain and red flags stop the plan before any other control.
- **Keyboard**: the pain choices, minutes, and buttons are normal controls.
- **Screen readers**: the pain and minute groups are fieldsets with legends; the passed list and the technique path have labels; errors use the alert role.
- **Reduced motion**: no required motion.

## Exceptions to webui/AGENTS.md

- Removing today's session needs no second tap, unlike the other apps' delete patterns. The reason is the safety rule: sharp pain means rest, and the control is only shown when that applies.
- The page has no padding on the smallest screens. This is a deliberate choice in the component.
- Open question: `webui/AGENTS.md` was not compared line by line.
