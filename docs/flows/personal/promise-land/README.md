# Promise Land

## Summary

Promise Land is a private list of **goals** (things you aim for) and **promises** (things you have committed to yourself). You can add an item with an optional due date, mark it done, edit it, delete it, and **draw** one at random to focus on. You can also turn an item into a task for today, and copy goals from your active My Path.

## Where it is reached

- Navigation: Personal, Tools group, as "Promise Land". Also in the Work group of the area links (`webui/src/features/navigation/lib/area-links.ts`).
- URL: `/tasks/promise-land` (route file `webui/src/app/(authenticated)/tasks/promise-land/page.tsx`; the group folder is not in the URL).
- Related entry points, not separate apps:
  - The Tasks page (`/tasks`) shows "Goals and promises due" in its Today view, with a link "Open Promise Land".
  - The Overview dashboard, Today and Growth screens read a summary of this list (`features/promise-land/lib/dashboard-data.ts`).
- Redirects from old addresses: `/people/promises` and `/organise/promises` go to `/personal/promises`. That is the separate Promises app, not this one.

## Sub-apps, tabs, and modes

- **Type filter**: "All", "Goals", "Promises" (above the list). It is a view on the same list, not a mode.
- **Draw from the hat**: a card that draws one open item. Part of this app.
- **From My Path**: a collapsed panel that appears only when an active My Path exists. It offers the path goal and its open checkpoints as goals. It shares this app's data.
- **Make a task**: a dialog that creates a task in the Tasks app. It shares the Tasks data, not this app's data.

## Access

- The page requires a signed-in user. The server page calls `validateIdentity()` (`webui/src/features/identity/lib/auth-guard.ts`) and reads only that person's file.
- Every action in `webui/src/features/promise-land/actions.ts` calls `validateIdentity()` itself and never trusts a user id from the client.

## Exits and outcomes

- Items are saved to the person's list. The list is the only place goals and promises live.
- "Make a task" adds a task for today to the Tasks app.
- "Open Promise Land" from the Tasks page returns here.
- No AI is used. Nothing is sent outside the app.

## Open questions

- No limit on the number of items was found in the add action. Whether a limit is intended is not known.
- "Done this week" counts completions by the UTC day of the stored time, while due dates use the local day. Near midnight the two can differ. Read from `features/promise-land/lib/promises.ts` (`completedLabel`, `countDoneSince`) and `lib/progress.ts`; not run.
- Layout, draw weighting in practice, and the notification of the Tasks page were checked by reading only.

## Index

- [architecture.md](architecture.md): parts, request path, connections.
- [flow.md](flow.md): the page, steps, and on-screen text.
- [design.md](design.md): layout, patterns, colour roles, interaction rules.
- [data.md](data.md): stored records and fields.
- [requirements.md](requirements.md): numbered requirements.

Related apps: [Tasks](../tasks/README.md), [Promises](../promises/README.md), [Path map](../path-map/README.md), [Decision journal](../decision-journal/README.md).

Architecture reference: [webui architecture](../../../webui/architecture.md).
