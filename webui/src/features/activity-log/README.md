# Activity log

A record of what each person completed, shown at `/personal/log` as **Classic** or **Quest**.

## Connect an app

Do this in the server action that saves the completion, after the save succeeds.

1. If the app is not in `SOURCE_LABELS` (`types.ts`), add it.
2. Record when work is done, and remove it when it is undone:

```ts
import { recordActivity, removeActivity } from "@/features/activity-log/lib/store";

const key = `habit:${habitId}:${day}`;
if (done) await recordActivity(username, [{ key, day, at: null, source: "habits", area: "discipline", proof: "self", label: "Habit" }]);
else await removeActivity(username, [key]);
```

Rules:
- `username` comes from `validateIdentity()`.
- `key` is the same for the same completion, so it counts once.
- `label` is a neutral name. Never text the person wrote.
- If the app saves a whole document, compare the old and new versions on the server to find what changed.
- Both calls return `false` on failure and never throw. Do not fail the user's save because of the log.
- Past work with a saved date can be imported with `recordActivity` and the same keys. Running it twice is safe.

## Quest switches

`/settings/quest` has two: **Quest system** (the Quest view here and the status panel on the Focus dashboard) and **Quest interface** (the look, only while the system is on). The look is the `data-quest-ui` block in `app/globals.css`.

XP values and levels are in `lib/xp.ts`. Test: `lib/activity.test.ts`.
