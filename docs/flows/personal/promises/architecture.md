# Promises I made: architecture

Whole-app context: [../../../webui/architecture.md](../../../webui/architecture.md).

## Parts

- **Route page** `webui/src/app/(authenticated)/personal/promises/page.tsx` (server component): checks identity, reads the list, and renders the client component with today's date.
- **Loading state** `app/(authenticated)/personal/promises/loading.tsx`: a loading block with "Loading your promises…".
- **Screen** `features/people/components/Promises.tsx` (client): the add form, the status line, the sections and the empty state.
- **Grouping rules** `features/people/components/promise-sections.ts` (pure): sorts each promise into due, open, missed or kept, and makes the count line.
- **Delete button** `features/people/components/TwoTapDelete.tsx` (client): arms for a second tap.
- **Model rules** `features/people/lib/model.ts`: the promise schema (text, ids, days, status) and `needsCheck` (open and checked seven or more days ago).
- **Store** `features/people/lib/store.ts` (server only): a list store under the namespace `people.promises`, capped at 50 items.
- **Actions** `features/people/actions.ts` (`"use server"`): `addPromiseAction`, `checkPromiseAction`, `deletePromiseAction`.
- **Shared**: `features/common/components/states.tsx` (empty and error states), `features/common/components/page-header`, `features/tools/tasks/lib/dates` (day keys), `features/activity-log/lib/store.ts` (via the people actions' `recordActivity` call).

## Server and browser split

- The server reads the list and the date and sends them to the browser.
- The browser shows the list and calls the actions for add, check and delete. Each action returns the full updated list, which replaces the one on screen.
- The text is checked on the server (length, required); the browser's 200-character limit is a convenience.

## Request path

Add:

```text
"Add" → addPromiseAction(text)
  → validateIdentity() → promiseInput.parse (text ≤ 200, not empty)
  → new promise: status "open", createdDay = today, checkedDay = today
  → promises.update → newest first, capped at 50
  → returns the updated list → page replaces the list
```

Check (Kept, Still working on it, Could not keep it, Reopen):

```text
button → checkPromiseAction(id, status)
  → validateIdentity() → id and status checked
  → sets status and checkedDay = today
  → if kept: recordActivity("tools:promise:<id>", "Kept a promise")
  → else: removeActivity("tools:promise:<id>")
  → returns updated list
```

Delete:

```text
"Delete" → "Tap again to delete" → deletePromiseAction(id)
  → removes the promise and its activity entry → returns updated list
```

## Connections to other apps

- **Activity log**: "Kept a promise" entries (key `tools:promise:<id>`, source Tools, area People, proof self). See [../activity-log/README.md](../activity-log/README.md).
- **Feel**: the "Practise an apology" link goes to `/personal/feel`, see [../feel/README.md](../feel/README.md).
- **Other people tools**: the same `features/people/` folder also holds Hard conversation and saved talks; those are separate apps and are not documented here.

## AI and external calls

- None. The promises page calls no model and no outside service.

## Failure handling

- Validation error: "Check what you typed and try again."
- Save or load error: "Could not save. Your text is kept. Try again." The typed text stays in the box.
- Client-side call failure: "Could not save. Try again."
- Activity log write failures are caught on the server (`recordActivity` does not throw); the promise change still saves.
