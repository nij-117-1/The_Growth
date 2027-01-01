# Trip checklist

## Summary

The Trip checklist is a fixed list of 17 things to check before a trip (documents, money, getting there, health and safety, and what to do if something goes wrong). The person ticks items as they are ready, can add up to 30 of their own items, and can start a new trip, which clears the ticks. When every item is ticked, the app records a "Trip checklist completed" entry in the activity log.

## Where it is reached

- Navigation: Personal, Tools group, as "Trip checklist" (`webui/src/features/navigation/lib/app-categories.ts`).
- URL: `/personal/trip-checklist` (route file `webui/src/app/(authenticated)/personal/trip-checklist/page.tsx`; the group folder is not in the URL).
- Redirects from old addresses (permanent, from `webui/next.config`):
  - `/tools/trip-checklist/...` goes to `/personal/trip-checklist/...`.
  - `/organise/trip-checklist/...` goes to `/personal/trip-checklist/...`.
- The page title (metadata) is "Trip checklist | Organise".

## Sub-apps, tabs, and modes

None. The page has one view. It links to the Roleplay practice app (see Exits).

## Access

- The server page calls `readTripAction()`, which calls `validateIdentity()` (`webui/src/features/identity/lib/auth-guard.ts`) and reads only that person's file.
- Every change calls `validateIdentity()` in `changeTripAction`. The owner is never taken from the client.

## Exits and outcomes

- **Completed**: when all 17 fixed items and all own items are ticked, the page says "All {n} ready. Your trip is ready to go." and the activity log gets one entry. Unticking any item removes that entry.
- **Start a new trip**: clears all ticks and keeps own items. The finished trip stays in the activity log.
- **Roleplay link**: "Practise lost luggage and check-in talk" goes to `/linguistic/roleplay` (route exists under `webui/src/app/(authenticated)/linguistic/roleplay/page.tsx`).
- No AI is used.

## Open questions

- Adding an own item when 30 already exist is a silent no-op on the server (`applyTripChange` returns the state unchanged). The page then clears the field with no message. Whether that is intended is not known.
- The stored file is read without normalising it (`readUserData<TripState>`), so a damaged file is used as it is. Not run.
- The pure rules have tests (`list.test.ts`, `reducer.test.ts`, `store.test.ts` in `webui/src/features/practical/trip/`). They were not run for this document.
- Layout at phone widths and dark mode were checked by reading classes only.

## Index

- [architecture.md](architecture.md): parts, request path, connections.
- [flow.md](flow.md): the page, steps, and exact on-screen text including the 17 items.
- [design.md](design.md): layout, patterns, colour roles, interaction rules.
- [data.md](data.md): stored record and fields.
- [requirements.md](requirements.md): numbered requirements.

Related apps: [Budget](../budget/README.md) (the "Budget written" item is about the same money), [Language roleplay](../../language/language-roleplay/README.md) (the practice link), [Activity log](../activity-log/README.md).

Architecture reference: [webui architecture](../../../webui/architecture.md).
