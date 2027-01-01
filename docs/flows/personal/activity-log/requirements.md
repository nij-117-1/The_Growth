# Activity log: requirements

Status key: Built (in code and reachable), Partial, Not built, Unknown.

## Functional

**ACTIVITY-LOG-FR-01: Classic view by default.** Status: Built.
- Acceptance: with the Quest system off, `/personal/log` shows the heading "Activity log" and the Classic summary.
- Source: `webui/src/app/(authenticated)/personal/log/page.tsx`; `features/activity-log/lib/settings.ts`.

**ACTIVITY-LOG-FR-02: Quest view when the Quest system is on.** Status: Built.
- Acceptance: with the Quest system on, the heading is "Quest log" and the page shows "Level" with the XP line.
- Source: `page.tsx`; `components/QuestSummary.tsx`.

**ACTIVITY-LOG-FR-03: View switch saves the choice.** Status: Built.
- Acceptance: pressing "Quest" in the "View style" group sets the Quest system on and the page then shows "Quest log".
- Source: `features/activity-log/components/ViewSwitch.tsx`; `features/activity-log/actions.ts`.

**ACTIVITY-LOG-FR-04: Timeline is newest first, grouped by day.** Status: Built.
- Acceptance: the first day heading is the newest day with entries, and each day shows "{n} completed".
- Source: `features/activity-log/lib/entries.ts` (`newestFirst`, `groupByDay`); `components/History.tsx`.

**ACTIVITY-LOG-FR-05: Filters by app and by area.** Status: Built.
- Acceptance: `/personal/log?source=tasks` shows only "Tasks" entries; `/personal/log?area=body` shows only "Body and safety" entries; both can be combined. "Clear filters" returns to the unfiltered list.
- Source: `page.tsx` (filter); `components/History.tsx` (chips).

**ACTIVITY-LOG-FR-06: Twelve-week calendar.** Status: Built.
- Acceptance: the calendar shows 12 weeks ending today, starting on a Monday, and the heading reads "Last 12 weeks".
- Source: `entries.ts` (`calendar`); `History.tsx`.

**ACTIVITY-LOG-FR-07: Same key counts once.** Status: Built.
- Acceptance: recording an entry twice with the same key leaves one entry.
- Source: `entries.ts` (`addEntries`).

**ACTIVITY-LOG-FR-08: Quest daily quests from today's list.** Status: Built.
- Acceptance: the Quest view lists up to three items that are still "todo", each as a link. With none, it shows "No quests waiting. Rest counts too."
- Source: `page.tsx` (`loadQuests`); `features/today/`.

**ACTIVITY-LOG-FR-09: XP rules.** Status: Built.
- Acceptance: a `measured` entry gives 30 XP, `session` 20 XP, `self` 5 XP, and self entries stop at 30 XP per day; level N needs 50 × N × (N − 1) XP in total.
- Source: `features/activity-log/lib/xp.ts`.

**ACTIVITY-LOG-FR-10: Quest switches on the settings page.** Status: Built.
- Acceptance: at `/settings/quest`, "Quest interface" is locked with the note "Turn on the Quest system first." while the system is off.
- Source: `features/activity-log/components/QuestSettingsForm.tsx`.

**ACTIVITY-LOG-FR-11: Entries cannot be added or edited from the browser.** Status: Built.
- Acceptance: the only server actions in `features/activity-log/actions.ts` change the Quest settings; log writes happen in `lib/store.ts` from source apps.
- Source: `features/activity-log/actions.ts` (header comment).

## Non-functional

- **Privacy**: the log is private to the signed-in account; no model or outside call is made. Source: page description; `actions.ts`.
- **Retention**: at most 50,000 entries, oldest dropped first. Source: `entries.ts` (`LOG_LIMIT`).
- **Timeline size**: the newest 100 entries are shown. Source: `History.tsx` (`SHOWN`).
- **Touch targets**: filter chips and view buttons are at least 44px tall on phones. Source: `History.tsx`; `ViewSwitch.tsx`; project rule in `webui/AGENTS.md`.
- **Screen readers**: calendar cells carry text; the progress bar has a label. Source: `History.tsx`; `QuestSummary.tsx`.

## Open questions

- No requirement for deleting or editing entries from this page: not built, not asked for in the catalogue. Confirm.
