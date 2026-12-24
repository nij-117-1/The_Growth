# Navigation

## Where to change things

- **Area links in the top bar and drawer:** `lib/area-links.ts`
- **Sidebars for Learning, Practice, Linguistic, Tools, Admin:** `src/config/navigation-areas.ts`
- **Tasks, Agent Builder and Settings pages; search; breadcrumb matching:** `lib/nav-index.ts`
- **Sidebar open or collapsed choice:** `src/components/layout/sidebar-preference.tsx`

## Layout by width

- **Below 768px:** menu button, brand with "Area · Page" under it, search, account. Subject, model and theme sit in the drawer. Tasks also has its own button for projects, labels and tools.
- **768 to 1279px:** the same top bar with subject, model and theme in it; the section sidebar shows, collapsed to icons until the user opens it.
- **1280px and up:** area links replace the menu button. Sidebars start open.

## What changed (December 2026)

### Finding pages
- Search covers every area, sidebar page, Tasks tool, Agent Builder page and settings page, plus page manager entries. Before, it covered page manager entries only.
- Search has arrow key selection, shows recently opened pages, and is filtered by role.
- The drawer shows areas in two columns, then the current area's pages, recent pages and settings. It now includes Tasks and Agent Builder pages.
- Sidebars with more than 10 links have a filter box with an empty state.
- Detail pages (below a sidebar entry) show breadcrumbs.
- Notes and Tasks moved out of "More" into the top bar.

### State and feedback
- One sidebar choice for all areas, kept in the `sidebar_state` cookie, so a reload does not flash.
- Only the most specific sidebar link is marked. It has a side bar and bold text, not colour alone.
- Tasks shows loading and empty states for projects and labels.
- Recent pages are no longer saved under the previous page's title.

### Keyboard and accessibility
- "Skip to content" link, and `?` opens a list of shortcuts.
- Ctrl/⌘+B is left to rich editors.
- Sidebar lists are navigation landmarks with `aria-current`; the toggle reports `aria-expanded`.
- Hidden group headings can no longer be focused in icon mode.
- The phone sidebar sheet has a close button and a real title.
- Larger touch targets on coarse pointers.

### Layout fixes
- Icon-mode sidebars scroll instead of cutting off links.
- Removed the extra page scroll on sidebar pages, the sideways scroll on `/chat` on phones, and the tab bar covering page titles on Learning hubs.
- Safe-area insets (`viewportFit: "cover"`).
- The theme button works on the first press when the theme follows the system.
- Agent Builder's admin links use the same case-insensitive role check as the rest of the app.
