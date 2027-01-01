# Idea Mixer: data

## 1. Saved mixes (server)

- **Name in code:** the shared attempts store, user-data namespace `gym.attempts` (`webui/src/features/gym/lib/store.ts`).
- **Storage and owner:** the per-person JSON store. The owner is the signed-in username.
- **Exercise id:** `create-mixer`. Only records with this id are shown as mixes.
- **Write frequency:** once per "Save only" or "Get AI feedback". Saving the same idea again updates the same record, as long as the pair has not changed.
- **Cap:** the shared store keeps the newest 500 attempts across all exercises.

**Fields of one saved mix**

- `id`: text. Random id made on the server for a new save. Required.
- `exerciseId`: text. Always `create-mixer`. Required.
- `app`: text. Always `create`. Required.
- `field`: text, up to 80 characters. Always empty for this screen.
- `prompt`: text, up to 2000 characters. The task text: `Combine “<first word>” and “<second word>” into one new idea.` Set by the app from the pair on screen. Required.
- `response`: text, up to 8000 characters. The idea the person wrote, as typed (the box limit is 8000 characters). Required to be non-blank for the mix to appear in the list.
- `feedback`: an object or empty. For "Get AI feedback", four text fields: `strength`, `improve`, `nextStep`, `example`. Empty for "Save only".
- `createdAt`: ISO date-time. Set on the first save. Required.
- `updatedAt`: ISO date-time. Set on each save. The saved-mixes list is sorted by this field, newest first.

**Example**

Example (made-up values):

```
{
  "id": "c41f7a2e-8b0d-4f6a-9e35-1d2c7b9a0f18",
  "exerciseId": "create-mixer",
  "app": "create",
  "field": "",
  "prompt": "Combine “lamp” and “bakery” into one new idea.",
  "response": "A bakery that bakes bread in the shape of the lamp's light, so the smell guides people home on dark evenings.",
  "feedback": null,
  "createdAt": "2027-01-02T07:30:00.000Z",
  "updatedAt": "2027-01-02T07:30:00.000Z"
}
```

**Who sets each field:** the app sets `id`, `exerciseId`, `app`, `prompt`, `createdAt`, and `updatedAt`. The person sets `response`. The AI model writes `feedback` only when asked.

**In the list:** the task text is shortened to 120 characters and the idea to 140 characters, with "…" when cut. Only the five newest are shown.

## 2. Draft (browser only)

Kept in the browser's local storage, per browser. Not sent to the server until the person saves or acts.

- **Key `gym.create.mixer.first`:** the first word.
- **Key `gym.create.mixer.second`:** the second word.
- **Key `gym.create.mixer.idea`:** the idea text.
- **Key `gym.create.saved.create-mixer`:** the id of the saved mix for the current pair, so saving again updates the same record. Cleared when a word changes.

A box the person emptied holds a single space, so the default word does not come back while typing. When the stored words are missing, the screen starts with "umbrella" and "library".

**Not kept:** the undo copy ("Put my last pair back") is held only in the page's memory. A reload loses it.

## 3. Word list (code, not stored)

The built-in list of 32 everyday words lives in `webui/src/features/gym/create/lib/mixer.ts`. Examples of entries: "umbrella", "library", "bicycle", "kitchen", "alarm clock", "phone booth". The list is fixed code; the person cannot add to it.

## 4. Progress and activity

- Each save adds an activity-log entry with key `gym:attempt:<id>`, label "Idea Mixer", area "craft", proof "self" (written by the shared save code). See [activity-log](../../personal/activity-log/README.md).
- Saves from this screen do **not** write a progress result. The save hook passes no counts, so the progress step returns early.

## 5. Try list (server)

- "Add to Try it this week" writes one item to `gym.tries`. See [creative-exercises data](../creative-exercises/data.md).

## Lifecycle

- **Created:** on the first save of a mix.
- **Changed:** saving the same mix again overwrites `response`, `feedback` and `updatedAt`. A save without AI keeps earlier feedback when the text is the same.
- **Deleted:** the shared actions include `deleteAttemptAction`; this screen has no delete button. Not traced which page uses it.
- **Exported:** no export on this screen.
- **Draft:** kept until the words or idea are cleared by the person. Not cleared when the person leaves.

## Links to other apps' data

- The shared attempts store is also used by [Idea Gym](../idea-gym/README.md) and the shared exercise runner. See [the shared gym doc](../../shared/gym-exercises/README.md).
