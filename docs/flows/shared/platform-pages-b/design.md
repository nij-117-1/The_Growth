# Design: platform pages (part B)

This file describes how the 24 pages in this folder look and behave, and which design rules the code follows. The project's UI rules are in `webui/AGENTS.md` (section "UI and UX rules"). Where a page differs from those rules, it is marked as an exception below, with the reason the code gives.

## Layout on desktop

- **Capped width.** Most pages wrap their content in one centred block with a maximum width. The widths used are `max-w-2xl` (Start here, Linguistic before a pair), `max-w-5xl` (Learn, Linguistic with a pair, My progress, My work), `max-w-6xl` (Skill tree detail, Mind Gym Today, Today's Training, Skills), and `max-w-7xl` (Practice, Tools, Utilities, Learning Tools).
- **Two columns on large screens.** Mind Gym Today uses a 3 to 2 split (`lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]`): today's pick and the week on the left, the goal form on the right. Today's Training uses 2 to 1 (`lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]`): the session on the left, the stage, week and links on the right. Skill tree detail places progress and guide side by side on desktop (source comment).
- **Trend cards** on My progress sit in two columns from `lg`.
- **Area grid.** Mind Gym's four areas sit in one row at `lg`, two columns at `sm`, and one column on a phone.

## Layout on a phone

- Phone layouts are set with Tailwind prefixes. `max-md:` styles apply below the `md` breakpoint only. Examples: Linguistic puts its tool list in compact rows on phones (`PhoneToolList`) and hides the full directory disclosure below `md` (`max-md:hidden`). Its spacing is tighter on phones (`max-md:space-y-4`).
- Path's week row uses a seven-column grid on all sizes (`grid-cols-7`), with the day letters above circles.
- Mind Gym's layout (`gym/layout.tsx`) raises the size of input text to 16px and sets touch targets to 44px on screens from `md` up to `lg` (tablets and landscape phones). The source comment says this is to stop iOS zooming on focus.
- Not run at phone widths. The above is from class names only (open question in `README.md`).

## Patterns and where they appear

- **Card** (`rounded-xl border bg-card p-4`). Used for most content blocks: Today's Training's stage, week and links cards; the Learn start card; the Linguistic pair section; each My progress trend. Skills page and Gym are similar.
- **Header block.** Almost every page has an `<h1>` in `text-2xl font-bold tracking-tight` (`sm:text-3xl` on Learn, Learning Tools and Linguistic) with one line of `text-sm text-muted-foreground` under it. Pages that use the shared `PageHeader` (Practice, Tools, Utilities, example pages) show an icon beside the title.
- **Empty state** (`EmptyState` from `features/common/components/states.tsx`). A dashed-border card with an icon, a title, a short text, and one button. Used by My progress ("Nothing to compare yet") and Skills (the "No skills yet" state). The component's source classes are `rounded-xl border border-dashed border-border bg-card`.
- **Alert** (`role="alert"` with `text-destructive`). Used for every read failure on the pages in this folder (Start here, Gym Today, Gym work, Today's Training, Linguistic).
- **Status line** (`role="status"`). Used on Gym Today for the practice count line.
- **Disclosure** (native `<details>` with a `<summary>`). Used for "Latest sessions" on My progress, and "Browse all N tools" on Linguistic (desktop only).
- **Hub list** (`CategoryHub` and `MenuHub`). A search box, then groups of tool cards. Used on General, Personal, Tools, Utilities.
- **Week strip** (seven circles, one per day). Used on Gym Today (`WeekStrip`) and on Today's Training (an inline list). Each circle has a screen-reader label with the day name, and "trained" or "no session".
- **Two-tap confirm** (`ConfirmButton`). Used on My progress to delete the history. The first tap changes the label to the confirm text, and the second tap runs the action.
- **Dialog** (Skills page). The removal dialog has a cancel button and a destructive button. Create and edit are opened from state flags; their forms were not read.
- **Primary action.** One solid `default` button per card. Examples: `Find a learning tool` on Learn when a subject exists, `Set my goal` on Today's Training with no path, and `Open the Daily Mix` on the My progress empty state.

## Colour roles

Colours are named by their role. The code uses theme tokens, not raw colour codes, for all of these.

- **Primary action:** `bg-primary` with `text-primary-foreground`, or the `default` button.
- **Surface:** `bg-card` on cards; `bg-muted` on bars and icon circles.
- **Muted text:** `text-muted-foreground` for helper lines and labels.
- **Error:** `text-destructive` on alert text, and the destructive button variant for removal.
- **Focus:** `ring-ring` on keyboard focus.
- **Border:** `border-border` and `border` on cards; `border-dashed` on empty states.
- **Loading or active highlight:** `border-primary/30 bg-primary/5` on the shared loading state (not used on these pages directly).
- **Decorative bar:** `bg-primary` on the share bar in My progress.

## Type and spacing rules the code relies on

- Headings: `font-semibold` for section titles, `text-lg` or `text-xl` for section headings, `text-2xl` or `text-3xl` for page titles.
- Body: `text-sm` with `sm:text-base` on intro text (Learn, Linguistic, Learning Tools).
- Spacing between blocks: `space-y-4`, `space-y-6` and `sm:space-y-8` on the page wrapper. Phones use tighter spacing on Linguistic (`max-md:space-y-4`).
- Long words: `break-words` or `min-w-0` on names and topic titles, so a long subject name wraps inside its card.
- Touch size: links and buttons use `min-h-11` on phones and `sm:min-h-6` or `sm:min-h-9` on larger screens, as in the "My progress" link on Mind Gym Today.

## Interaction rules

- **Destructive actions.** Delete on My progress uses the two-tap confirm and names the object ("Delete progress history"). Removal on Skills uses a dialog. Undo was not checked for either.
- **Progressive disclosure.** My progress collapses "Latest sessions" with `<details>`. Linguistic collapses the full tool directory on desktop. Both use the native element, as the rule asks.
- **Keyboard and screen readers.** The Edit icon buttons on Skills have `aria-label` (`Edit <name>`); the Delete icon buttons show `title="Delete"` and their label was not confirmed. Icon-only status circles on Today's Training have `aria-hidden` with a `sr-only` text label. The navigation block on Learn has `aria-label="Next step"`. Sections use `aria-labelledby`. Dashboard view switch has `aria-label="Dashboard view"`.
- **Reduced motion.** The share bar on My progress uses `motion-safe:transition-[width]`, so the change is animated only when motion is allowed. The loading spinner in the shared loading state uses `motion-safe:animate-spin`.
- **Errors.** Plain sentences, with the input or data kept. Examples: "Your saved work could not be loaded. It has not been deleted. Reload to try again."

## Exceptions to `webui/AGENTS.md`

Six pages carry an `Adopted design` comment. The rules allow an adopted design to differ from the UI rules, and the source comment gives the reason for each.

- **Start here** (`start/page.tsx`): the saved kind of field is shown in the form. The success state points to today's training. The form says what saving changes. Reason given: the kind of field was always reset before.
- **Mind Gym Today** (`gym/page.tsx`): one solid primary action (today's pick). The daily session moves to a quiet row below. The goal form is closed for new people. A visible week strip replaces a count sentence.
- **My progress** (`gym/progress/page.tsx`): each trend shows its two periods as bars beside the words. The empty state gives a real example and a button. The page ends with a next step.
- **Learn** (`learn/page.tsx`): a start card at the top says which subject is active, or gives three steps when none is. Recent pages are offered first. The subject picker moves below them.
- **Today's Training** (`path/page.tsx`): the no-path start points first to "Set my goal" (the goal form at `/start`), with the path map as a second step. The no-stage state gives a real checkpoint example.
- **Linguistic** (`linguistic/page.tsx`): the first card is today's round, with the only primary button. Due count and progress show before the pair and level. The full tool directory is behind a disclosure on desktop (the sidebar lists every tool). Phones keep the compact list.

Other differences from the rules, found in this pass:

- **Desktop-first layout.** Pages set widths for desktop, as the rule asks. No exception found.
- **Hard-coded colours.** None found in the page files read. Child components were not checked for colours.
- **Phone and touch sizes.** Most links and buttons use `min-h-11`. Not every button was checked, for example the ones inside child components.
- **AI labelling.** The pages describe AI features in text (for example "The AI uses it as background in every learning tool" on Learn). The AI-generated labels inside the tools are not in this folder.

## Open questions

- Colours, spacing and states inside child components were not read. Their on-screen text and visual patterns are not described here.
- Dark mode was not checked.
- Phone layouts were not run. Statements about phone layout come from class names only.
