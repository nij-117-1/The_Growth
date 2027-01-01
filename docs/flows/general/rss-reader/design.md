# RSS Reader: design

## Layout

### Desktop (1366 by 768 and wider)

- The viewer has the filter bar across the top, then two panes: the article list on the left and the reader on the right once an article is open.
- The header has the title, the unread count, the **Refresh** control and the tab bar (**Viewer** / **Manager**).
- The manager lists feeds as cards in a column; the feed dialog opens over the page.
- Touch and click targets are 32px (`sm:h-8`) from `sm` up.

### Phone and tablet

- The reader replaces the list when an article is open; **Back to articles** returns to the list.
- The tab bar and **Refresh** share one row (the navbar already names the page, so the page title is not repeated).
- Buttons and tab links are 44px tall below `sm` (`h-11`, `min-h-11`).
- The tab bar takes the full row, with two equal tabs.
- The **Add feed** button shows only its icon on phones; its words are screen-reader only.
- The reader is 16px body text on phones.

## Patterns

- **Article card:** title, source, category, relative time, and an **Unread** label. Read articles are shown without the label.
- **Filter bar:** a search field and three selects, with **Unread only** as a toggle.
- **Two-pane reader:** list and reader, with the reader's own actions at its top.
- **Status line:** a polite status region for a partial load failure.
- **Empty state:** a centred card with an icon, a title, a short text, and one or two actions (**Follow** buttons, **Add your own feed**).
- **Skeleton rows** while the list loads.
- **Feed card:** name, address link, category, interval, enabled switch, and icon buttons for refresh, edit and delete.
- **Feed dialog:** a form with a **Test feed** action beside the address field, and a **Settings** section.
- **Alert dialog:** the delete confirmation.
- **Toast:** the **Fetch failed** message in the Manager.

## Colour roles

- **Primary action:** **Add feed** and **Save changes** (the dialog's submit).
- **Secondary action:** **Refresh**, **Test feed**, the **Follow** buttons (outline).
- **Destructive:** the **Delete** button in the confirm dialog; the error alert; the follow error.
- **Unread:** the **Unread** label and the unread count use the foreground colour (to stand out from read articles, which are muted).
- **Muted text:** times, sources, categories, and the notes.
- **Disabled feeds:** the **Disabled** badge (outline).
- **Current tab:** the active tab has the card surface and a shadow; the inactive tab is muted.

## Type and spacing

- Page title: large bold heading from `sm` up.
- Article titles: base semibold. Summaries: small muted text, clipped to a few lines.
- Feed card title: base semibold.
- Filter selects: full width on phones, with the label above each.

## Interaction rules

- **Reading marks the article read at once.** There is no confirm, and no undo for a single article. **Mark all read** also marks at once, with no confirm.
- **Destructive delete** uses a confirm dialog (**Delete “<name>”?**) with the result stated in the text.
- **Enabled switch** changes at once, with no confirm. A disabled feed is shown with the **Disabled** badge.
- **Suggested feeds** are one tap, with a spinner on the chosen button and all follow buttons disabled during the request.
- **Keyboard:** the tab bar and buttons take focus with visible rings (`focus-visible:ring-2`). The reader's close is the **Back to articles** button.
- **Screen readers:** the active tab has `aria-current="page"`. The feed address link says **(opens in a new tab)**. Icon buttons have names (for example **Edit <name>**). The status line is a polite status region; the errors are alerts.
- **Reduced motion:** the spinners are animated only in the normal motion setting (`animate-spin`); the app does not add motion elsewhere.
- **Light and dark:** theme tokens for all surfaces, text and borders.

## Exceptions to webui/AGENTS.md

- The code has an **Adopted design** comment (design-lab, 2026-12-30). It adds one-tap **Follow** buttons in the empty state, read and unread tracking with an **Unread** label, the unread count, **Unread only**, **Mark all read**, **Next unread article**, and a **You're all caught up** state. The comment says the layout, the navigation and the two-pane reader are unchanged. These additions are intentional.

## Open questions

- Colour contrast of the **Unread** label and the muted times in dark mode was not checked in a browser.
- The two-pane reader on a tablet in portrait, and the tab bar at the smallest phone widths, were not run in a browser; the classes were read.
- The **Unread** label's reading by a screen reader was not run.
