# Activity log: architecture

Whole-app context: [../../../webui/architecture.md](../../../webui/architecture.md).

## Parts

- **Page** `app/(authenticated)/personal/log/page.tsx` (server component): loads the log and the Quest settings, chooses the view, applies the filters from the query string, and renders the summary, calendar and timeline. Sets `dynamic = "force-dynamic"`.
- **Loading state** `app/(authenticated)/personal/log/loading.tsx`: three skeleton blocks with the screen-reader text "Loading your activity log…".
- **Store** `features/activity-log/lib/store.ts` (server only): reads the log, records and removes entries (used by other apps), reads and writes the Quest settings.
- **Entry rules** `features/activity-log/lib/entries.ts` (pure): cleans each entry, merges by key, counts periods, builds the calendar and the day groups.
- **XP rules** `features/activity-log/lib/xp.ts` (pure): XP per proof level, the daily self-tick cap and the level formula.
- **Settings rules** `features/activity-log/lib/settings.ts` (pure): reads the two Quest switches from stored data.
- **Types** `features/activity-log/types.ts`: the areas, source labels, proof levels and entry shape.
- **Summary components**: `ClassicSummary.tsx`, `QuestSummary.tsx`, `History.tsx` (calendar, timeline, filter chips), `ViewSwitch.tsx`.
- **Actions** `features/activity-log/actions.ts` (`"use server"`): `setActivityViewAction` and `setQuestSettingAction`. Both call `validateIdentity()` and then `revalidatePath("/", "layout")` so the look updates everywhere.
- **Quest settings form** `features/activity-log/components/QuestSettingsForm.tsx` (client): used by `app/(authenticated)/settings/quest/page.tsx`.
- **Shared helpers**: `PageHeader`, `SetPageTitle`, `loadToday` and `buildToday` (for the daily quests), `dateKey` and the date helpers in `features/tools/tasks/lib/dates`.

## Server and browser split

- Reading, counting and XP all happen on the server when the page renders. The browser receives finished numbers and lists.
- The only client code on this page is the view switch (a form that calls a server action) and the Quest settings form on `/settings/quest`.
- The log is written only on the server, by the source apps. The client cannot add an entry: the comment in `actions.ts` says so, and only the Quest settings have an action.

## Request path

```text
Browser opens /personal/log?area=body
  → Page (server) → validateIdentity() → who is signed in
  → readActivity(username) → reads the activity-log file
  → readQuestSettings(username) → reads activity-view file
  → summarize / previousWeek / calendar / newestFirst (pure)
  → Quest view only: loadToday → buildToday → first three "todo" items
  → render summary, calendar, filtered timeline
```

Switching view:

```text
Button "Quest" in form → setActivityViewAction(formData)
  → validateIdentity() → writeQuestSettings({ system: true })
  → revalidatePath("/", "layout") → page re-renders
```

## Connections to other apps

- **Writers** (about 30 files call `recordActivity` or `removeActivity`). Examples in this app's own code path: the food diary (`features/tools/food-diary/actions.ts`) writes a "Food diary day" entry; the promises store (`features/people/actions.ts`) writes "Kept a promise"; the Brain check-in (`features/gym/check/actions.ts`) writes through the progress store as "Brain check-in".
- **Readers**: the skill workspace (`features/skill-workspace/`) reads the log for skill progress and links to `/personal/log`.
- **Today**: the Quest view depends on `features/today/` for the daily list.
- **Settings**: `/settings/quest` changes the two switches that this page reads.
- Other personal apps that feed this log: see [../food-diary/README.md](../food-diary/README.md), [../promises/README.md](../promises/README.md), [../brain-check-in/README.md](../brain-check-in/README.md), [../reminders/README.md](../reminders/README.md).

## AI and external calls

- None. No model is called and nothing is sent outside the server. Therefore the eu-compliance-review note about model calls does not apply. Personal data is still involved: completion history is personal data, so the page says it is private to the account.

## Failure handling

- If the log file is damaged, `readActivity` throws. The page catches that, logs it on the server, and shows the alert "Your activity log could not be loaded. Nothing was changed. Reload to try again." Nothing is overwritten.
- If the Quest settings cannot be read, the page falls back to Classic.
- If the daily quests cannot be loaded, the Quest view shows "Today's quests could not be loaded." and the rest of the page still renders.
