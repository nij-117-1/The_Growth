# Real situations: data

The app keeps one list of saved feedback on the person's account, writes one activity record per finished practice, and reads the person's path (owned by the My Path area). The chat is never stored. The library of moments is fixed in the code and is not per person.

## 1. Saved feedback (account, `path.situations`)

- **Name**: saved feedback.
- **Storage**: user data namespace `path.situations`, in the person's data folder (`<USER_DATA_DIR>/<username>/path.situations.json`; `USER_DATA_DIR` defaults to a `user-data` folder under the app data folder, `DATA_DIR`).
- **Owner key**: the username from `validateIdentity()`.
- **Write frequency**: when feedback is saved, and when an item is deleted.
- **Cap**: 30 items (`SITUATION_LIMITS.saved`). The newest is first; the list is cut to 30.
- **Reading**: each record is checked with its schema when read. Records that do not match are dropped (`normalizeSaved`).

Fields:

- **id**: text, 1 to 64 characters. Meaning: the record's id (a random UUID made on the server). Required: yes. Set by: the app.
- **pathId**: text, up to 64 characters. Meaning: the path that was active when the feedback was saved. Empty when the person had no path. Required: yes (may be empty). Set by: the app.
- **title**: text, up to 120 characters. Meaning: the title of the moment, or "Own: <who>" for an own situation. Required: yes. Set by: the app (from the library or the person's description of who is there).
- **wentWell**: text, up to 600 characters. Meaning: what the person did well, with something they actually said. Required: yes. Set by: the model.
- **changeOne**: text, up to 600 characters. Meaning: the one change to make next time. Required: yes. Set by: the model.
- **betterLine**: text, up to 600 characters. Meaning: a better line, in the person's own words. Required: yes. Set by: the model.
- **createdAt**: text, up to 40 characters (an ISO time). Meaning: when the feedback was saved. Required: yes. Set by: the app.

Example (made-up values, labelled "Example"):

```json
{
  "id": "5a2f9d10-7c4e-4b8a-a3d1-0e9c6b2f8d47",
  "pathId": "example-path",
  "title": "Asking for more time",
  "wentWell": "You said clearly what you needed and gave a reason.",
  "changeOne": "Offer a date before you explain the reason.",
  "betterLine": "Could I have until Friday, and I will send a draft by then?",
  "createdAt": "2026-02-14T09:12:00.000Z"
}
```

Which saved items are shown: the list for the active path, plus any item with no path or with a path that no longer exists. Items from other existing paths are kept but not shown. This keeps every record visible or deletable.

## 2. The person's path (read only here)

- **Name**: the path document.
- **Storage**: user data namespace `path.paths`. Written by the My Path area, not this app.
- **What this app reads**:
  - **activeId**: text or empty. The active path.
  - **paths**: a list of paths. For the active path, this app uses **id**, **pack** (one of "medicine", "sport", "general"), **field** (text, the person's field name), and **goal** (text, the person's goal).
- **Use here**: the field choice starts on the path's pack; the page shows "Your path: {goal}"; the path's field and goal are sent to the model with each call when the moment is in the same field.

## 3. Activity record

- **Name**: activity-log entry for situation practice.
- **Key**: `path:situation:<saved id>`. One per saved feedback.
- **Fields**: source "path", area "people", proof "session", label "Situation practice", day, and time.
- **Written by**: the feedback action, when there is no safety concern. Written after the save attempt, so it is written even if the save failed.
- **Removed by**: the delete action, for the deleted item's key.

## 4. The chat and feedback on screen (memory only)

- **Name**: the conversation and the unsaved feedback.
- **Storage**: the practice component's state in the browser. Not written anywhere.
- **Fields**: the moment (or own situation: who, and what is happening), the messages (up to eight of the person's turns and the replies), the draft, the feedback, and the safety flag.
- **Lifetime**: until the page is left, "Practise again", or "Choose another situation".

## 5. The library (fixed in the code)

- **Name**: moments and team moments.
- **Storage**: `webui/src/features/path/situations/scenarios.ts`. Not per person. Twelve field moments and seven team moments.
- **Fields of each moment**: id, title, goal, role (the AI's role), opening line (the AI's first line), detail label and example, and for team moments a group flag.

## Lifecycle

- **Created**: on each saved feedback (not on a safety concern).
- **Changed**: not edited after saving.
- **Deleted**: by the delete action (two presses), with its activity record. Not undoable.
- **Capped**: at 30 items; the oldest falls off when the list is full.
- **Exported**: none. "Copy better line" copies the line to the clipboard only.
- **Old records**: items that do not match the current schema are dropped when the list is read. They are removed from the file the next time the list is written, because each write uses the cleaned list (`updateSaved` calls `normalizeSaved` first).

## Links to other data

- **My Path**: this app reads the path document and never writes it.
- **Activity log**: the situation-practice records above.
- **Everyday Conversations** and **Hard conversation**: separate stores; not read here.
