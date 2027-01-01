# Idea Gym: data

## 1. Saved rounds (server)

- **Name in code:** the shared attempts store, user-data namespace `gym.attempts`. Read and written through `webui/src/features/gym/lib/store.ts`.
- **Storage:** the per-person JSON store (`USER_DATA_DIR`, or `DATA_DIR/user-data`), one file per person and namespace.
- **Owner key:** the signed-in username.
- **Write frequency:** once per "Save only" or "Get AI feedback". Saving the same round again updates the same record (the saved id is kept in the browser, see section 2).
- **Shared with:** every shared exercise and the Create screens. Idea Gym rounds are the ones whose `exerciseId` is `create-idea-gym` and whose `app` is `create`.
- **Cap:** the store keeps the newest 500 attempts across all exercises (`LIMITS.attempts`). Older ones are dropped when the list is read.

**Fields of one saved round**

- `id`: text. A random id made on the server for a new round. Required.
- `exerciseId`: text. Always `create-idea-gym` for this app. Required.
- `app`: text. Always `create` for this app. Required.
- `field`: text, up to 80 characters. Empty for Idea Gym (the field box is not shown on this screen). Optional.
- `prompt`: text, up to 2000 characters. The question the round answered. Set by the person (or by the AI when they asked for a new question, and then edited or accepted). Required.
- `response`: text, up to 8000 characters. The round as one text. Built by the app in this order:
  - a line "Best idea: <the chosen idea>",
  - optionally "Made better: <the improved text>" (only when filled in),
  - then "All ideas (N):" followed by one "- " line per idea, oldest first.
  - The whole text is cut to 8000 characters. The chosen idea is first, so a cut does not lose it.
- `feedback`: an object or empty. When the person used "Get AI feedback", it holds four text fields: `strength`, `improve`, `nextStep`, `example`. Empty for "Save only". Set by the AI model, checked for shape by the app.
- `createdAt`: ISO date-time. Set on the first save. Required.
- `updatedAt`: ISO date-time. Set on each save. Required.

**Example**

Example (made-up values):

```
{
  "id": "6a1e9f0c-4b7d-4d2e-8c3a-2f9b7e1d5a60",
  "exerciseId": "create-idea-gym",
  "app": "create",
  "field": "",
  "prompt": "How could a long wait in a queue become enjoyable?",
  "response": "Best idea: A queue game where each person shares one fact\n\nAll ideas (3):\n- A queue game where each person shares one fact\n- Music chosen by the people in line\n- Free tea at the front",
  "feedback": null,
  "createdAt": "2027-01-02T18:40:00.000Z",
  "updatedAt": "2027-01-02T18:40:00.000Z"
}
```

**Who sets each field:** the app sets `id`, `exerciseId`, `app`, `createdAt`, and `updatedAt`. The person sets `prompt` and the content of `response`. The AI model writes `feedback` only when asked.

## 2. Draft and saved-id (browser only)

Kept in the browser's local storage, per browser, not per account. Not sent to the server until the person saves or asks for something.

- **Key `gym.create.ideagym`:** the round in progress, as one JSON text. Fields:
  - `step`: "setup", "list", or "pick".
  - `topic`: the question, up to 2000 characters.
  - `minutes`: 1, 3, 5, or 0 (no timer). Default 3.
  - `endsAt`: a time in milliseconds when the timer ends, or 0 for no timer.
  - `ideas`: the list of ideas, newest first, up to 100. Each idea is text up to 200 characters.
  - `best`: the chosen idea, up to 200 characters.
  - `improved`: the "Make it better" text, up to 8000 characters.
- **Key `gym.create.saved.create-idea-gym`:** the id of the saved round for this question, so that saving again updates the same record. Cleared on "Start a new round".

If the stored draft cannot be read, the app starts from an empty round (a safe default).

## 3. Progress record (server)

- **Name in code:** progress results store `gym.results`, written by `recordSession` in `webui/src/features/gym/progress/lib/store.ts`.
- **Written after:** a successful save from this screen (not when the save fails). Saves from the Idea Mixer do not write this.
- **Key:** `gym:create:<attempt id>`.
- **Fields:** area "ideas", activity "Idea Gym", `correct` = number of ideas, `total` = the "different kinds" count the person typed (clamped to 0 through the number of ideas; 0 when left blank).
- **Why it matters:** the progress page counts these numbers. No list of ideas is stored here.

## 4. Activity log (server)

- Each saved round also adds one entry to the activity log, key `gym:attempt:<attempt id>`, written by the shared save code. Label "Idea Gym", area "craft", proof "self". The activity log is described in [activity-log](../../personal/activity-log/README.md).

## 5. Try list (server)

- Choosing "Add to Try it this week" writes one item to `gym.tries`. See [creative-exercises data](../creative-exercises/data.md).

## Lifecycle

- **Created:** on the first save of a round. A new question for a new round gets a new id.
- **Changed:** each save of the same round overwrites `response`, `feedback`, and `updatedAt`. A save without AI keeps the earlier feedback when the text is the same.
- **Deleted:** the shared actions include `deleteAttemptAction` (`webui/src/features/gym/actions.ts`). This screen has no delete button, and which page calls that action was not traced.
- **Exported:** no export on this screen. The shared saved-work page may offer one; not checked.
- **Draft:** kept until "Start a new round" clears it. Not removed when the person leaves the page.
- **Old records:** the store drops the oldest attempts beyond 500 across all exercises.

## Links to other apps' data

- Reads and writes the shared attempts store used by [Creative Exercises](../creative-exercises/README.md) and the shared exercise runner. See [the shared gym doc](../../shared/gym-exercises/README.md).
- Writes to the progress store and the activity log. See [activity-log](../../personal/activity-log/README.md).
