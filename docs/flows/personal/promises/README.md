# Promises I made

## Summary

Promises I made is a short list of small things a person has promised other people, checked once a week. Each promise is one line of text. Every seven days the app asks "Did you keep it?" and the person marks it kept, still working on it, or not kept. There is no score and no streak; the page shows counts only.

Terms used in this folder:

- **Promise**: one line of text the person wrote, with the day it was made and the day it was last checked.
- **Time to check**: a promise whose last check was seven or more days ago and that is still open.
- **Open**: a promise still being worked on, checked again in a week.
- **Not kept**: a promise the person marked as not kept. The page says "It happens. Telling the person early helps."
- **Kept**: a promise marked kept. It is counted in the Activity log.

## Where it is reached

- Navigation board: Personal category, **Promises** (`/personal/promises`). The Personal category is listed in the Dashboard Overview only.
- Page title: "Promises I made | Organise" (metadata). On-page heading: "Promises I made".
- Old addresses (permanent redirects in `webui/next.config`): `/people/promises` and `/organise/promises`, both to `/personal/promises`.

## Sub-apps, tabs, and modes

No tabs and no sub-apps. The list is grouped into four sections on one page: **Time to check**, **Open**, **Not kept**, and **Kept**. Each section appears only when it has items.

## Access

- Sign-in is required. The page and every action call `validateIdentity()`; the person sees and changes only their own promises.
- No AI is involved.

## Exits and outcomes

- **Kept it** adds an Activity log entry ("Kept a promise", People area, self proof).
- **Could not keep it**, **Reopen**, and **Delete** remove that Activity log entry.
- A link "Practise an apology" appears under each "Not kept" promise and goes to `/personal/feel`.

## Open questions

- The list keeps the newest 50 promises; whether the person is told when older ones are dropped was not found in the code. The code drops silently.
- The "Kept" entries stay in the list; no way to archive them was found.
- Layout at phone and desktop widths was read from classes only.

## Index

- [architecture.md](architecture.md): parts, server and browser split, request path, connections.
- [flow.md](flow.md): steps and page specification.
- [design.md](design.md): layout, patterns, colour roles, interaction rules.
- [data.md](data.md): the stored promise record and its lifecycle.
- [requirements.md](requirements.md): numbered requirements with status and source.

Architecture of the whole webui: [../../../webui/architecture.md](../../../webui/architecture.md). Related: [../activity-log/README.md](../activity-log/README.md), [../feel/README.md](../feel/README.md).
