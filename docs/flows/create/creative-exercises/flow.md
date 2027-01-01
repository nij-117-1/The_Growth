# Creative Exercises: flow

## Steps

1. The person opens `/create` from the Create category. The page loads with the person's "Try it this week" list already filled in.
2. The person either:
   - opens one of the six exercise cards (see the branches), or
   - adds an idea to the "Try it this week" list, or
   - reports what happened to an idea, or
   - deletes an idea.
3. After an add, report, or delete, the page refreshes its data and stays on `/create`.

**Branches**

- Exercise card "Idea Gym" → `/create/idea-gym`.
- Exercise card "Idea Mixer" → `/create/mixer`.
- Other four cards → `/gym/x/<id>` (shared runner, see [the shared gym doc](../../shared/gym-exercises/README.md)).
- "My progress" → `/gym/progress`.
- Waiting banner → jumps to the "Try it this week" panel.
- Not signed in → `/login`, then back to `/create` after sign-in.

## Page: Creative Exercises

**Identity**

- Route: `/create`.
- Source: `webui/src/app/(authenticated)/create/page.tsx`, with the hub view in `webui/src/features/gym/create/components/CreateHub.tsx`.
- Route group: `(authenticated)`, removed from the URL.
- Server component for the route and the hub. The try panel is a client component.

**Purpose**

Give the person a short list of ways to have ideas, and a place to keep ideas they want to test.

**Layout regions**

1. Header: title, description, and the "My progress" button.
2. Waiting banner (only when at least one idea has no result yet).
3. Exercise list: six cards in one section headed "Exercises".
4. "Try it this week" panel: add form, then either the empty state or the list.

**On-screen text**

Source: `webui/src/features/gym/create/components/CreateHub.tsx` and `webui/src/features/gym/create/components/Tries.tsx`.

- Header (region 1):
  - Title: "Creative Exercises".
  - Description: the category tagline "Get better at having ideas and making things." (source: `webui/src/features/gym/catalog.ts`), then "Pick one below. Rough ideas are welcome."
  - Button: "My progress".
- Waiting banner (region 2), one of:
  - "One idea is waiting for a result: tell us what happened", or
  - "N ideas are waiting for a result: tell us what happened" (N is the count).
- Exercise list (region 3):
  - Section heading: "Exercises".
  - Each card shows the exercise title, its one-line description, and "about N min". The six titles are "Idea Gym", "Creative Challenge", "Idea Mixer", "Reinvent It", "Creative Unblock", "Inspiration Journal".
- "Try it this week" panel (region 4):
  - Heading: "Try it this week".
  - Explanation: "Pick one idea and test a small version in real life, for example “cook the soup idea for one person”."
  - Note: "Shared across all your skills. It is one list for this page."
  - Add form label: "The idea and your first small step". Placeholder: "For example: ask three neighbours which bench they would use". Button: "Add" (while saving: "Saving…").
  - Success note: "Added. Try it in real life, then tell us what happened."
  - Failure note: "Could not save. Your idea is still in the box, so try again."
  - Count line: "N waiting for a result · N done".
  - Each item shows a status line: "Waiting for a result" or "Done".
  - Result form label: "What happened when you tried it?" Button: "Save" (while saving: "Saving…").
  - Result failure: "Could not save. Your answer is still in the box, so try again."
  - Done group summary: "Done (N)".
  - Delete button: "Delete". After the first tap it reads "Tap again to delete this idea".

**States**

- **Empty (no tries yet):** heading "No tries yet"; text "Start with one small idea. Choose an example to fill the box, or write your own."; three example buttons that fill the add box (they do not add anything):
  - "Cook the soup idea for one person"
  - "Ask three neighbours which bench they would use"
  - "Make a two-minute sketch of the jar idea"
- **Loading:** no full-page loading state. The add and save buttons show "Saving…" while the action runs, and the other controls stay usable.
- **Error (add):** the text "Could not save. Your idea is still in the box, so try again." appears under the add button. The text is kept.
- **Error (report result):** "Could not save. Your answer is still in the box, so try again." The answer is kept.
- **Error (network or server refusal on delete):** the delete action returns a failure flag, but the panel shows no message for it. Not confirmed in the code read; see Open questions.
- **Success (add):** the add box empties and the note "Added. Try it in real life, then tell us what happened." appears. The new item is at the top of "Waiting for a result".
- **Success (report):** the item moves to "Done", and the result text appears as "What happened: …".

**Actions**

- Exercise card: opens the exercise. No confirmation. The hub itself holds no draft.
- "My progress": opens `/gym/progress`.
- "Add": saves the idea in the try list. Disabled while the box is empty. Limit 300 characters. Nothing is sent to an AI model.
- Example button: fills the add box with the example text. It does not save.
- "Save" on a waiting item: records the result. Disabled while the box is empty. Limit 1000 characters.
- "Delete" (two taps): removes the item and its activity entry. Undo: none. The first tap names the action; only the second tap removes it.

**Data on this page**

See [data.md](data.md). The page reads the "Try it this week" list only. Exercise titles and minutes come from the code, not from storage.

## Open questions

- **Delete failure message:** `deleteTryAction` returns `{ ok: false }` on failure, and the two-tap button in `webui/src/features/gym/progress/components/ConfirmButton.tsx` was not read in full for how it shows a failure. Whether the person sees a message is not confirmed.
- **Phone layout:** the order of the cards and the panel on a phone was taken from the class names. Not rendered in a browser.
- **Example buttons** sit inside the empty-state box. Their tap size follows the class names (`min-h-11`), not a measurement.
