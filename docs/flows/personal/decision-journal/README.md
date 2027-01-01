# Decision journal

## Summary

The Decision journal is a private log of **real choices**. The person writes what they chose, what they expect to happen by a **check date**, and how sure they are. On or after the check date, they come back and record **what really happened** and whether it went **as expected, partly, or not as expected**. Over time the page shows how well their guesses matched what happened. No AI reads it.

## Where it is reached

- Navigation: Personal, Tools group, as "Decision journal" (`webui/src/features/navigation/lib/app-categories.ts`).
- URL: `/personal/decisions` (route file `webui/src/app/(authenticated)/personal/decisions/page.tsx`; the group folder is not in the URL).
- The page has a back link "← Think" to `/think`.
- Redirect from an old address: `/think/decisions/...` goes to `/personal/decisions/...` (`webui/next.config`, and `MOVED_ADDRESSES`).
- The page's metadata title is "Decision journal | Mind Gym". The on-screen title is "Decision journal".

## Sub-apps, tabs, and modes

None. One view. The write form, the grouped list, and the calibration summary are all on the same page.

## Access

- The page calls `validateIdentity()` (`webui/src/features/identity/lib/auth-guard.ts`) and reads only that person's decisions.
- Every action in `webui/src/features/gym/decisions/actions.ts` calls `validateIdentity()` itself.
- Text stays on the server and is not sent to any model ("No AI reads it").

## Exits and outcomes

- A decision is saved and waits for its check date.
- On or after the check date, a decision is "Ready to check"; the person records what happened, and it moves to "Checked".
- Each write and each check adds an entry to the activity log.
- Deleting a decision removes its activity entries.
- The calibration summary appears after three checks.

## Open questions

- Checking the same decision twice is not blocked by the server: a second check replaces the first and the activity entry is written again under the same key. Whether that is intended is not known.
- The server accepts any whole-number "how sure" from 50 to 99, while the page offers only 50, 60, 70, 80, 90 and 99. Not a visible problem; noted for consistency.
- The shared page header description and the metadata say "Mind Gym". The page is filed under Personal. The reason is not in these files.
- Layout at phone widths was checked by reading classes only.

## Index

- [architecture.md](architecture.md): parts, request path, connections.
- [flow.md](flow.md): the page, steps, and exact on-screen text.
- [design.md](design.md): layout, patterns, colour roles, interaction rules.
- [data.md](data.md): stored records and fields.
- [requirements.md](requirements.md): numbered requirements.

Related apps: [Promise Land](../promise-land/README.md) (goals and promises; a separate list), [Activity log](../activity-log/README.md) (receives the write and check entries).

Architecture reference: [webui architecture](../../../webui/architecture.md).
