# Counter & Countdown: design

## Layout

**Desktop (1366 × 768 and wider).** The page is capped at a maximum width (`max-w-5xl`). The tabs sit at the top on the left. Counter and countdown cards form a two-column grid from the `md` breakpoint. The add form is a single row of fields on wide screens.

**Phone.** One column. The tab list spans the full width and its triggers are 44 px tall (`h-11`). Buttons use `h-11` and `size-11` on phones, and drop to `md:h-8` / `md:size-8` on desktop. The timers strip sits above the counter grid.

## Patterns

- **Tabs**: switch between Counter and Countdown. Their content stays mounted while the page is open.
- **Card**: one counter or countdown. Its header holds the name and actions; its body holds the big number, the progress bar and the buttons.
- **Form**: add forms are hidden behind a "New counter" or "New countdown" button, except when the list is empty.
- **Dialog**: edit uses a modal dialog. Delete uses an alert dialog that names the object.
- **Strip**: the timers strip is a bordered panel with a tinted background (`bg-primary/5`).
- **Toast**: confirms adds, edits and resets; the reset toast has an Undo action.

## Colour roles

- **Primary action**: the default button and the progress fill (`bg-primary`).
- **Goal reached and done**: primary text (`text-primary`).
- **Warning or destructive**: the delete icon (`text-destructive`) and the error text (`text-destructive`).
- **Muted text**: descriptions, units and the footnote (`text-muted-foreground`).
- **Surfaces**: cards use `bg-card`; the progress track uses `bg-muted`; borders use the default border token.

No raw colour codes are written in these files.

## Type and spacing

- Counts use `text-5xl` with tabular figures. Countdown clocks use `text-5xl`, rising to `md:text-6xl`.
- Card titles use the shared card title style and `break-words`, so long names wrap.
- Vertical rhythm uses `space-y-4` and `sm:space-y-6` on the page.

## Interaction rules

- **Destructive actions**: delete asks for confirmation in a dialog that names the object ("Delete {name}?"). Reset on a counter uses an undo toast instead of a dialog.
- **Progressive disclosure**: quick starts and the add form are shown only when they are needed. Limits disable the add button with a reason.
- **Keyboard and screen readers**: every icon button has an `aria-label`. Progress bars use `role="progressbar"` with min, max and now values. Countdown clocks use `role="timer"` with a full spoken label. Status text uses `aria-live="polite"`. Errors use `role="alert"`.
- **Reduced motion**: the progress fill uses `motion-reduce:transition-none`.

## Exceptions to webui/AGENTS.md

- `CounterCountdownPage.tsx` carries an "Adopted design" comment (design-lab, 2026-12-30). It differs from the house rules on purpose: the timers strip sits above the Counter tab so a running timer is never hidden by the tab, quick starts stay on screen while a name is unused (not only in the empty state), and the title uses the shared `PageHeader`.
- The Counter's Reset uses an undo toast instead of a two-tap button. The house rule allows "a confirm that names the object, or an undo", so this is compliant.
- Not checked: layout at phone width, contrast, and dark mode. These are from reading classes only.
