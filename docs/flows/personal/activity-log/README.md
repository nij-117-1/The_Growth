# Activity log

## Summary

The activity log shows everything a person has completed across the app, in one place. It has two views: a plain **Classic** overview, and a **Quest** view that adds levels, experience points (XP) and daily quests. Other apps write the entries; this page only reads them. Nothing on this page adds or edits an entry.

Terms used in this folder:

- **Activity entry**: one completed thing, with a day, an app source, an area and a proof level.
- **Source**: the app that recorded the entry (for example Tasks or Mind Gym).
- **Area**: one of eight life areas (Mind, Knowledge, Craft, Language, Discipline, Body and safety, People, Life and work).
- **Proof**: how sure the app is that the work happened: `measured` (a scored result), `session` (a finished session) or `self` (the person ticked it).
- **XP**: points worked out from the log every time it is read. They are never stored.

## Where it is reached

- Navigation board: Personal category, **Activity log** (`/personal/log`). The Personal category is listed in the Dashboard Overview only.
- URL: `/personal/log`. Filters are query strings: `/personal/log?source=<id>` and `/personal/log?area=<id>`, and both can be combined.
- Old addresses (permanent redirects in `webui/next.config`): `/growth/log` and `/organise/log`, both to `/personal/log`.
- Skill workspace link: the skill status panel links to `/personal/log`.
- Quest settings live at `/settings/quest` (the Quest system and Quest interface switches). They are not on this page.

## Sub-apps, tabs, and modes

- **Classic** (default): counts for today, the last 7 days and the last 30 days, the count for the 7 days before those, effort by area, a 12-week calendar and a day-grouped timeline.
  - Shares the parent's data. Design: the Classic summary sits in the same page layout.
- **Quest**: shown when the Quest system is on. Level, XP to the next level, XP by area, and up to three daily quests.
  - Shares the parent's data. Its look (glowing panels) is applied only when the Quest interface is also on.
- The view switch is a two-button control labelled **View style**: **Classic** and **Quest**.

## Access

- Sign-in is required. The page calls `validateIdentity()` on the server, so the person sees only their own log.
- The log is private to the signed-in account. The page says so: "Private to your account."
- The Quest choices are saved by server actions that also check identity. The browser cannot add log entries.

## Exits and outcomes

- From the Classic view, **Open today's list** goes to `/dashboard`.
- From the Quest view, each daily quest links to its own app (the link comes from the task's `href`).
- From an empty log, **See today's list** goes to `/dashboard`.
- Filter chips link back to the same page with a query string. **Clear filters** returns to `/personal/log`.

## Open questions

- The code has no way to delete or edit an entry from this page. Entries leave only when the source app removes its key (for example when a habit is unticked). Confirm this is intended.
- Quest daily quests are built from the same "today" data as the dashboard. This was checked by reading `loadToday` and `buildToday`, not by running the page.
- Layout at phone and desktop widths was checked by reading the Tailwind classes only. It was not run in a browser.

## Index

- [architecture.md](architecture.md): parts, server and browser split, data path, links to other apps.
- [flow.md](flow.md): the page steps and page specification.
- [design.md](design.md): layout, patterns, colour roles, interaction rules.
- [data.md](data.md): the stored log, its fields, and the settings record.
- [requirements.md](requirements.md): numbered requirements with status and source.

Architecture of the whole webui: [../../../webui/architecture.md](../../../webui/architecture.md).
