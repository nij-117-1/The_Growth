# Activity log: flow

## Steps

1. The person opens `/personal/log` (or a filtered link such as `/personal/log?source=tasks`).
2. The server checks who is signed in and reads the log and the Quest settings in parallel.
   - Branch: the log cannot be read → the error alert is shown and the summary is not drawn.
3. The server chooses the view from the Quest system switch.
   - Branch: system on → Quest view. System off → Classic view.
4. The page shows the heading and the view switch.
   - The heading is "Quest log" in the Quest view and "Activity log" in the Classic view.
5. The summary is drawn for the chosen view.
6. If the log is empty → the empty state is shown. If it has entries → the 12-week calendar and the timeline are shown.
7. The timeline applies the `source` and `area` filters from the query string, newest first.
   - Branch: no entries match → "Nothing matches these filters." with **Clear filters** when a filter is set.
8. The person may press the view switch (**Classic** or **Quest**). That saves the choice and the page refreshes.
9. The person may open a daily quest, a dashboard link, or a filter chip.

## Page 1: Activity log (`/personal/log`)

**Identity**
- Route: `/personal/log`. Source: `webui/src/app/(authenticated)/personal/log/page.tsx`.
- Route group `(authenticated)` is removed from the URL. Server component.

**Purpose**
- Show everything completed, as a plain overview or as quests.

**Layout regions**
1. Page header with icon, title, description and the view switch.
2. Summary area: the Classic summary or the Quest summary.
3. Empty state, or the calendar and the timeline.

**On-screen text**

Header and description (both views):
- Title, Classic: "Activity log". Title, Quest: "Quest log". Source: `page.tsx`.
- Description: "What you have completed, across all your skills, so you see the whole picture. Private to your account."
- View switch label (`aria-label`): "View style". Buttons: "Classic", "Quest". Source: `components/ViewSwitch.tsx`.

Error (log cannot be read):
- "Your activity log could not be loaded. Nothing was changed. Reload to try again." Source: `page.tsx`.

Classic summary (`components/ClassicSummary.tsx`):
- Panel heading: "How much you completed".
- Period labels: "Today", "Last 7 days", "Last 30 days".
- Line: "The 7 days before that:" followed by the count and "completed."
- Button: "Open today's list".
- Panel heading: "Effort by area, last 30 days".

Quest summary (`components/QuestSummary.tsx`):
- Heading: "Level" followed by the number.
- Progress bar label: "Progress to level" followed by the next level number.
- Line: "{into} of {needed} XP to level {level + 1}. {total} XP in total."
- Heading: "Daily quests".
- Empty quests: "No quests waiting. Rest counts too."
- Failed quests: "Today's quests could not be loaded."

Calendar (`components/History.tsx`):
- Heading: "Last 12 weeks".
- Line: "Active on {n} of {m} days".
- Legend: "Fewer", "More".
- Each cell's screen-reader text: "{day}: {count} completed".

Timeline (`components/History.tsx`):
- Heading: "Timeline". Right-hand note: "Newest first".
- Filter groups: "Apps" (first chip "All apps") and "Areas" (first chip "All areas").
- Empty after filtering: "Nothing matches these filters." and "Clear filters".
- Day headings show the weekday, day and month, then "{n} completed".
- Footer when more than 100 entries: "Showing the newest 100 of {n}."

Empty log (`page.tsx`):
- Heading: "Nothing logged yet".
- Text: "Ticking off a task on today's list adds a line here and updates your totals. Work from before this log started is not shown."
- Example label: "Example, not your data". Example row: "Water the plants" with "Tasks · Life and work".
- Button: "See today's list".

**States**
- Empty: the example above is shown, labelled as made-up.
- Loading: the route's `loading.tsx` shows "Loading your activity log…" for screen readers, with three placeholder blocks.
- Error: the alert above. The page does not show partial data.
- Success: the summary, calendar and timeline. The next action is "Open today's list" in Classic or the quest links in Quest.

**Actions**
- View switch → saves the view and refreshes. No confirmation needed: it is reversible.
- Filter chips → link to the same page with a query string. No data change.
- "Clear filters" → link to `/personal/log`.
- Quest links and "Open today's list" → other pages.

**Data on this page**: see [data.md](data.md).

## Page 2: Quest settings (`/settings/quest`), reached from this page's logic

**Identity**
- Route: `/settings/quest`. Source: `webui/src/app/(authenticated)/settings/quest/page.tsx`, form in `features/activity-log/components/QuestSettingsForm.tsx`. Client component.

**Purpose**
- Turn the Quest system (levels, XP, quests) and the Quest interface (the game-like look) on or off.

**Layout regions**
1. A list with two rows, each with a title, a note and a switch.

**On-screen text**
- "Quest system": "Levels, XP, area stats and daily quests, counted from your activity log. Switching it off keeps your history."
- "Quest interface": "A game-like look for the whole app, with glowing panels. Works in light and dark, and looks best in dark."
- Added when the interface row is locked: "Turn on the Quest system first."
- Error toast: "Could not save. Try again."

**States**
- The interface switch is disabled while the system is off.
- Error: the toast above. The switch is shown optimistically while the save runs (`useOptimistic`); the toast says the save failed.

**Actions**
- Each switch → saves the choice, then refreshes the server data. Reversible by flipping it back.

## Branches summary

- Log unreadable → error alert (no summary).
- Quest system off → Classic.
- Quest system on, quests unreadable → Quest view with the quest error line.
- Filter matches nothing → "Nothing matches these filters.".
