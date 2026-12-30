# Feature layout standard

Status: draft v0.1 (2026-12-30), proposed. No app code has been changed to match it.

Scope: the layout of feature pages (subapps). It adds detail to section 3.1 of `APP_DESIGN_STANDARD_FEATURES.md`. Picture of the layouts: `docs/mockups/feature-layouts.html`.

## 1. What was wrong

Measured on an empty account at 1920 by 1080 and 1366 by 768. 190 pages were measured. Pages that need a saved item, and addresses that redirect, were left out. "Width used" is the distance from the leftmost to the rightmost visible content, against the space beside the sidebar. It does not count gaps inside that span.

- At 1920, 42 pages used less than 55% of the width, and 32 more used 55% to 74%.
- At 1366, 34 pages used less than 75%.
- `globals.css` sets `max-w-5xl`, `max-w-6xl` and `max-w-7xl` to no limit. `max-w-2xl` and `max-w-3xl` still apply. So a page is usually either full width or a thin column.
- Some thin columns are not centred, which leaves one large empty side (My Path, Idea Gym, Agents by skill).
- Some titles sit at the left edge while the content below is centred (Debate, Chat rooms).
- Session pages show two headings and two descriptions, then a table with one empty "New session" row.
- Reminders: the example chips do not wrap and run off both sides.
- Challenge Giver shows the "choose a skill" message twice.

## 2. Choose a page type

Every feature page is one of these five. Pick by what the person does on it.

### Run: fill in a form, read a result

Examples: Resource suggestor, Vision, Ingredients, Visual feedback.

- Two columns: inputs 380px, result takes the rest.
- Use `ExplainerPageShell`, which already does this.
- The result column shows an example while empty.

### Stage: do one focused activity

Examples: drills, timers, games, Idea Gym, Mixer, Pause.

- A centred block of at most 77.5rem: the activity (up to 56rem) and a 320px side panel.
- The side panel holds history, settings, tips or progress. It drops below the activity when there is no room.
- With nothing to put in the side panel, centre the activity alone, with its title inside the same column.

### Document: settings, long forms, long reading

Examples: Account, AI settings, Calculators.

- A block of at most 64rem, centred.
- Group headings and help sit in a left column (16rem), fields on the right (up to 42rem).
- Short independent cards may sit two across.

### Collection: browse or manage many things

Examples: tool lists, saved sessions, Milestones, Chat rooms.

- Full width.
- Cards use `grid-cols-[repeat(auto-fill,minmax(18rem,1fr))]`, so no page sets its own column count.
- A table is used only when there are at least two columns worth comparing.

### Workspace: a canvas, editor or chat

Examples: maps, Margin Reader, agent chat, Notes.

- Full width and full height below the navbar. Panes scroll, not the page.

## 3. Rules for every type

1. One container per page. The header and the content share the same left and right edges.
2. Do not use a narrow centred column for a Collection or Run page.
3. Header: one `h1`, one line of purpose, actions on the right. Use `PageHeader` from `features/common`.
4. One title per page. A component inside the page does not add a second title or description.
5. Say a message once.
6. The main action is visible at 1366 by 768 without scrolling.
7. An empty state is at most 15rem tall and offers the next action.
8. Do not show a list that holds nothing but an untouched item. Open the item instead.
9. Switch columns by the width of the container (`@container`), not the window, because the sidebar changes the space available.
10. No sideways scrolling. Rows of chips and buttons use `flex-wrap`.
11. Do not use `max-w-5xl`, `6xl` or `7xl`. They do nothing here.
12. Sizes: 1.5rem between blocks, 1rem inside a card.

Accessibility, touch sizes and states follow `APP_DESIGN_STANDARD_FEATURES.md` and `webui/AGENTS.md`.

## 4. Check before a page is ready

- The page names its type.
- At 1920 by 1080: no empty side larger than the other by more than 10rem, unless the side holds a panel.
- At 1366 by 768: title, main input and main action are visible.
- At 390 wide: one column, no sideways scrolling.
- Checked with no data and with a lot of data.

## 5. Suggested order of work

1. Fix the two plain defects: the Reminders chips and the doubled Challenge Giver message.
2. Build one `FeaturePage` component (`type="run" | "stage" | "document" | "collection" | "workspace"`) so the widths live in one place. It does not exist yet.
3. Fix the session picker once. It is shared, so every page that uses it gains.
4. Move the Stage pages, then the Document pages.
5. Add an automated width and overflow check to the Playwright tests.

## 6. Not checked

Filled results, pages that need a saved item, dark mode, keyboard use, and phone layout. The audit ran with no skill selected, so some pages showed only a "choose a skill" message.
