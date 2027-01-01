# Craft Studios: data

The studio pages keep almost nothing of their own. The studio list, the drills, the masters, and the project ideas are fixed code. The stored data below is what the pages read or write.

## 1. Any-field name (browser only)

- **Key:** `gym.field` in the browser's local storage, per browser. Not sent to the server by these pages.
- **Written by:** the field box on `/create/studio` and on `/create/studio/any`, on each keystroke.
- **Read by:** the exercise screens for the any-field studio's tools, which use the name as the field for the task. See the shared gym doc.
- **Limit:** 80 characters (`LIMITS.field` in `webui/src/features/gym/types.ts`).
- **Example:** Example value: `pottery`.
- **Lifecycle:** kept until the person changes it in the browser. Never cleared by these pages.

## 2. Practice results for Music (server, read and written)

- **Name in code:** the gym practice store, user-data namespace `gym.practice` (`webui/src/features/gym/practice/lib/store.ts`).
- **Owner key:** the signed-in username.
- **Written by:** the Music "I did it" button, through `logStudioAction`, which adds an entry with kind "studio".
- **Read by:** the Music studio page, which keeps only entries of kind "studio".
- **Cap:** the store keeps at most 5000 entries (`LOG_LIMIT`), across all kinds.

**Fields of one entry**

- `at`: text, ISO date-time, set on the server when the entry is made. Required. The calendar day is worked out from it.
- `kind`: text. For these entries, always "studio". Required.
- `activity`: text, up to 40 characters, matching the pattern for studio activities: one of "ear", "rhythm", "colour", "figure" or "record", optionally followed by up to two dot-separated parts. For "I did it", the value is "record". Required.
- `correct`: whole number, 0 to 1000. For "I did it", 0. Required.
- `total`: whole number, 0 to 1000, and not less than `correct`. For "I did it", 0. Required.
- `ms`: number or empty. For studio entries, empty (not timed). Optional.

**Example**

Example (made-up values):

```
{
  "at": "2027-01-02T08:05:00.000Z",
  "kind": "studio",
  "activity": "record",
  "correct": 0,
  "total": 0,
  "ms": null
}
```

**Who sets each field:** the server sets `at`; the studio save sets `kind`, `activity`, `correct`, `total`, and `ms`. The person sets nothing here directly (the button only sends "record" with zeros).

**Read for display:** the Music steps count today's entries by activity (`webui/src/features/gym/studio/lib/ladder.ts`):

- "Ear" counts today's entries whose activity starts with `ear.<mode>` for the week's mode, up to the daily target.
- "Rhythm" counts today's entries starting with `rhythm.<level>` for the week's level, up to the daily target.
- "Sing or play" is marked done when any of today's entries has the activity `record`. The "I did it" button writes exactly that.

Only the studio entries are used on this page.

## 3. Activity-log entry for a Music save (server)

- Each "I did it" also adds one entry to the activity log. Key: `gym:studio:<random id>`. Area "craft". Proof "measured". Label "Studio drill". Counts of 0 and 0. Written through the progress store's log path. See [activity-log](../../personal/activity-log/README.md).

## 4. Fixed studio content (code, not stored)

- `webui/src/features/gym/studio/studios.ts`: the nine studios and the "any" studio. Each has a name, a blurb, whether a photo helps feedback, and five techniques, five drills, five masters, and five project ideas. Example drill (for Drawing and art): "Draw one mug from five angles."
- `webui/src/features/gym/studio/exercises.ts`: the common tools and the 32 studio exercises as records. Not stored per person.
- `webui/src/features/gym/studio/lib/daily-drill.ts`: picks one drill by calendar day. The same drill for everyone on the same day. Nothing is stored for the pick.

## Lifecycle

- **Created:** the any-field name when typed in the browser; a practice entry on each "I did it" press.
- **Changed:** the any-field name when typed again. Practice entries are not changed after they are written.
- **Deleted:** no delete is offered on these pages for practice entries. The any-field name is removed only by clearing the browser storage or by typing over it.
- **Exported:** no export on these pages.
- **Old records:** practice entries are kept until the 5000-entry cap; the oldest are dropped when the cap is reached.

## Links to other apps' data

- The practice entries are read by the Music page only here. The Practice Log's own store is separate (`practice-log`); see [Practice Log](../../organise/practice-log/README.md) for what that store holds.
- The activity-log entry is read by [activity-log](../../personal/activity-log/README.md).
- The any-field name is read by the exercise screens. See the [shared gym doc](../../shared/gym-exercises/README.md).
