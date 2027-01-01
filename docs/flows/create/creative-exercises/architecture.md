# Creative Exercises: architecture

This page is the Create hub. It is mostly a menu: it reads the exercise list, reads the person's "Try it this week" list on the server, and lets the person add, report on, and delete items in that list. It calls no AI model.

## The parts

- **Route page** (`webui/src/app/(authenticated)/create/page.tsx`): a server component. It checks the sign-in, reads the "Try it this week" list for that person, and renders the hub with that list. It sets the page title to blank, because the header is inside the hub.
- **Create layout** (`webui/src/app/(authenticated)/create/layout.tsx`): a server component shared by all Create pages. It checks the sign-in, reads the active master subject (the subject the person is studying, chosen on the Learn page), and wraps the page in the area shell. It also sets larger touch sizes for tablets and landscape phones.
- **Hub view** (`webui/src/features/gym/create/components/CreateHub.tsx`): a server-rendered view with the header, the waiting banner, the exercise cards, and the "Try it this week" panel. It has no `"use client"` line.
- **Exercise catalogue** (`webui/src/features/gym/create/exercises.ts`): fixed data for the six Create exercises (titles, one-line descriptions, minutes, starter questions, and the instructions the AI coach would use). Read here for titles and minutes only. Other fields are used by the shared runner.
- **Try-list panel** (`webui/src/features/gym/create/components/Tries.tsx`): a client component. It holds the text box, the "Add" button, the per-item result form, and the delete button.
- **Try-list rules** (`webui/src/features/gym/create/lib/tries.ts`): pure rules. Limits, example ideas, the split into waiting and done, and the clean-up of stored data.
- **Try-list store** (`webui/src/features/gym/create/lib/store.ts`): server-only read and locked update of the person's list.
- **Try-list actions** (`webui/src/features/gym/create/actions.ts`): server actions that add an item, record a result, and delete an item. Each checks the sign-in itself.
- **Two-tap button** (`webui/src/features/gym/progress/components/ConfirmButton.tsx`): the shared delete button. The first tap changes the label to a warning; the second tap deletes.
- **Shared pieces**: the page header and the empty-state box from `webui/src/features/common/components/`.

## Server and browser split

- Server: the route page, the layout, the list store, and the three actions. Anything that reads or writes the person's data runs here, so the browser never chooses whose list it is.
- Browser: the text box, the examples, the two-tap button, and the pending labels. The browser holds no list of its own. After an add, the action refreshes the `/create` path, so the next render shows the new item.

Why it matters: the owner of the list comes from the sign-in on the server in every action. A request cannot change another person's list by sending a different name.

## Request path

```
Browser opens /create
  → route page (server) → validates sign-in → reads the person's try list
  → hub (server) renders cards and the try panel
Person adds an idea
  → Tries panel (browser) → addTryAction (server) → validates sign-in
  → updates the try list (locked write) → refreshes /create
Person reports a result
  → reportTryAction (server) → validates sign-in → updates the item
  → records one activity-log entry keyed to that item → refreshes /create
Person deletes an item
  → deleteTryAction (server) → validates sign-in → removes the item
  → removes the activity-log entry keyed to that item → refreshes /create
```

## Connections to other apps

- **Idea Gym** (`/create/idea-gym`) and **Idea Mixer** (`/create/mixer`): opened from the cards, not from the shared runner. See [idea-gym](../idea-gym/README.md) and [idea-mixer](../idea-mixer/README.md).
- **Shared exercise runner** (`/gym/x/<id>`): the other four cards. See [the shared gym exercises doc](../../shared/gym-exercises/README.md).
- **Progress**: "My progress" opens `/gym/progress`. A report on a try does not appear there as a score; it is only an activity entry.
- **Activity log**: each report adds one entry labelled "Tried an idea", and each delete removes it. See [activity-log](../../personal/activity-log/README.md).
- **Craft Studios** and **Visual Feedback** do not read this list. The list is one list for the whole Create page.

## AI and external calls

- **No model call** happens on this page. The example ideas are fixed text in the code.
- **Personal data is stored**: the ideas and results the person types are kept in their account. The data is not sent anywhere from this page. The privacy review rules apply to this stored text; see `eu-compliance-review` for the checklist (retention, export, and deletion).
- **External services**: none.

Architecture overview for the whole webui: [docs/webui/architecture.md](../../../webui/architecture.md).
