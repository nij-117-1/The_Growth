# Activity log: design

## Layout

**Desktop (about 1366 by 768 and wider)**
- Content is capped at the `max-w-6xl` width class of the page wrapper.
- Classic: the counts panel takes two of five columns on the left; effort by area takes three on the right.
- Quest: the level panel and the daily quests sit side by side.
- The calendar comes next, full width. The timeline below it uses two columns of day cards from the large breakpoint up.
- The view switch sits at the top right of the header.

**Phone**
- One column. The counts come first, then effort by area, then the calendar (scrolls sideways in its own box if needed), then the filter chips and the timeline.
- Filter chips are at least 44px tall on phones (the project rule) and get smaller only from the small breakpoint up.
- The view switch buttons are 44px tall on phones and 36px from the small breakpoint up.

## Patterns

- **Summary panel**: a bordered card with a bold heading. Used by both views.
- **Period counts**: a small grid of three boxes. The middle box ("Last 7 days") is highlighted in the primary tint because it is the main comparison.
- **Bar list**: area names, a thin bar and a number. Bars are drawn against the largest area.
- **Progress bar**: used for XP to the next level.
- **Calendar**: a grid of small squares, one per day, 12 weeks, shaded in four steps.
- **Timeline group**: one card per day with the date heading and a count, then rows of label and metadata.
- **Filter chips**: pill links. The selected chip has a tinted background and `aria-current`.
- **Empty state**: a dashed box with a real-looking example marked as not the person's data.
- **Switch row**: a label, a description and a switch on the right (Quest settings).

## Colour roles

- Primary action: the outline button for "Open today's list" and the chosen view.
- Highlight: the primary tint for the 7-day count and the active filter chip.
- Muted text: descriptions, day counts, metadata.
- Error: destructive border and text for the load failure and quest failure.
- Calendar shades: muted for no activity, then three steps of primary tint up to full primary.
- Quest panel: a primary-tinted border and background to mark the game view.

Colours are theme tokens only (no raw colour codes).

## Type and spacing

- Headings use the font weights from the shared UI components. The level is the largest text on the Quest view.
- Numbers use tabular figures so columns line up.
- Spacing between sections is 16px on phones and 24px on desktop.
- Text inputs are not on this page, so the 16px field text rule does not apply here.

## Interaction rules

- No destructive actions on this page. Nothing here can delete an entry, so no confirmation is needed.
- View switch and Quest switches are reversible, so they act at once and refresh.
- Filters are links, so Back and bookmarks work.
- Keyboard: every chip, button and switch is reachable with a visible focus ring.
- Screen readers: each calendar cell has text such as "2026-12-30: 3 completed". The progress bar has a label.
- Reduced motion: the page has no animations of its own; the Quest look is static.

## Differences from the project UI rules (`webui/AGENTS.md`)

- The page code says it is an "Adopted design (design-lab, 2026-12-30)". The project rule asks for desktop first; the code builds the grid from one column upward and widens at the large breakpoint. Checked by reading the classes only; not run at any width.
