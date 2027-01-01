# Trip checklist: architecture

## Parts

- **Route page** `webui/src/app/(authenticated)/personal/trip-checklist/page.tsx` (server): reads the person's saved state and passes it to the client component.
- **Client component** `webui/src/features/practical/trip/TripChecklist.tsx`: shows the progress, "Next up", the sections, the own-items list, the add form, and the reset button. Holds the state and runs each change.
- **Server actions** `webui/src/features/practical/trip/actions.ts`: `readTripAction` and `changeTripAction`. Each validates the owner and the input, writes through the shared user-data store, and updates the activity log when the trip is complete.
- **Fixed list and rules** `list.ts`: the 17 fixed items in five sections, the own-item limit, the completion check, and the "next item" choice. Pure.
- **Reducer** `reducer.ts`: the input schema (`tripChange`) and `applyTripChange`, which returns the new state for one change. Pure.
- **Shared delete button** `webui/src/features/practical/shared/TwoTapDelete.tsx`: the two-tap delete for own items.
- **Shared error state** `webui/src/features/common/components/states.tsx` (`ErrorState`): the failure message with "Try again".

## Server and browser split

- The **server** validates each change, applies it to the stored state inside the file lock, and writes the activity log entry.
- The **browser** shows the result returned by the server. It does not compute the saved state on its own, except for the counts it shows while a change is in flight.
- Why it matters: the activity log is written on the server, so a tick on one device is recorded once, in the person's own log.

## Request path

```
Open /personal/trip-checklist
  → server: readTripAction → validateIdentity → readUserData(trip-checklist)
  → client: TripChecklist(initial)

Tick an item (or add, remove, start a new trip)
  → run(change) → changeTripAction (server)
  → validateIdentity → tripChange (zod) → updateUserData(trip-checklist)
      → applyTripChange(state, change, newId)
  → if not a reset:
      complete? → recordActivity("tools:trip:<id>")
      not complete? → removeActivity("tools:trip:<id>")
  → result ok: state replaced, change confirmed on screen
  → result error: message shown with "Try again" (the same change is retried)
```

## Connections to other apps

- **Activity log** (`webui/src/features/activity-log/lib/store.ts`): receives one entry per finished trip, with source "tools", area "life", proof "self", label "Trip checklist completed". Uses the trip id in the key, so each trip counts once.
- **Roleplay practice** (`/linguistic/roleplay`): a link only. See [Language roleplay](../../language/language-roleplay/README.md).
- **Navigation**: the Personal map and the old trip-checklist addresses redirect here (see `README.md`).

## AI and external calls

- No AI model is called. No external service is called.
- Personal data here is the person's own checklist items (their own words, for example "plug adapter"). They are stored in their file only.
- eu-compliance-review: not needed for model calls; the data is the person's own checklist.
