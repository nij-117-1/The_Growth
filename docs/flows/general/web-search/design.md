# Web Search: design

## Layout

### Desktop (1366 by 768 and wider)

- One column, capped at a medium-wide width (the page container is `max-w-4xl`), centred.
- The header (title and one line) is at the top.
- The form card sits below the header. From the `sm` width up it is sticky under the top navigation bar, so the query stays in view while results scroll.
- Results are a numbered list of cards, one per row, with the rank number in the order of the list.
- The Advanced filters panel opens under the form. Its three selects sit side by side in a three-column grid.

### Phone

- The same single column. The form stacks: query field on its own row, then engine and result count side by side, then the Search button full width.
- Touch targets are 44px tall on phones (`h-11`). From the `md` width up the controls shrink to 32px (`h-8`).
- The form is not sticky on a phone. When a search starts, the page scrolls the results into view, and the focus leaves the field so the on-screen keyboard closes.
- The Copy links button moves beside the count line and does not wrap (`max-sm:flex-nowrap`).

## Patterns

- **Form card:** the query row, the selects, and the Search button, in one card (`Card` with `py-0`).
- **Collapsible:** the Advanced filters panel (`Collapsible`). Closed by default, so the form stays short.
- **Result card:** one card per result, with the host in small grey text, the title as a link, the snippet, the address and a copy button.
- **Empty state:** a centred card with an icon, a heading, one line and example buttons.
- **Alert:** the failure message in a red-bordered box, with **Try again**.
- **Skeleton:** four grey placeholder cards while the first page loads.

## Colour roles

- **Primary action:** the Search button.
- **Muted text:** the description, the count line, the privacy line, the host name and the address.
- **Danger:** the failure alert border, icon and message.
- **Filter panel:** a light tinted background (muted) so it reads as a secondary panel.
- The empty-state globe icon uses the primary colour. No raw colour codes are used in this app.

## Type and spacing

- The page title is larger from the `sm` width up.
- Result titles are semibold, snippets and addresses are small.
- Spacing between result cards is three units. Form rows use a two-unit gap on phones.

## Interaction rules

- **Destructive actions:** none. The app deletes nothing and stores nothing, so there is no confirm step.
- **Progressive disclosure:** the Advanced filters panel is collapsed until opened. The active filter count shows as a badge (**active**) on the trigger.
- **Keyboard and screen readers:** every control has a visible focus ring. Icon-only actions have names. The count line and loading line use `role="status"`. Failures use `role="alert"`. The results list is a labelled section (**Search results**). Result links say **(opens in a new tab)**.
- **Reduced motion:** the chevron and the spinner stop animating when the person prefers reduced motion (`motion-reduce` classes).
- **Light and dark:** the colours are theme tokens, so both modes follow the theme.

## Exceptions to webui/AGENTS.md

- The code has an **Adopted design** comment (design-lab, 2026-12-30). Its differences are stated there on purpose: the loading line names the engine and the query, each result has its own **Copy link** action, and the phone layout keeps one column with 44px targets.
- The AGENTS.md rule "one primary action per view" is met: the Search button is the only primary control, and **Load more results** is a secondary outline button.

## Open questions

- Colour contrast and the sticky form's overlap with the navigation bar were not checked in a browser.
