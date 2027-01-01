# Emotion check-in: architecture

## Parts

- **Page** (`webui/src/app/(authenticated)/personal/feel/check-in/page.tsx`): a server page. It checks the session, reads the person's check-in history, takes the current time once on the server, and passes both to the screen. Sets the title "Emotion Check-in | Feeling Exercises".
- **Loading state** (`loading.tsx` in the same folder): a placeholder for the history while it loads, with the text "Loading your past check-ins…".
- **Screen** (`webui/src/features/gym/feel/components/CheckIn.tsx`): the client component. It holds the form, the "same as last time" and example fill-ins, the save, the delete, and the history list.
- **Matched action** (`webui/src/features/gym/feel/components/MatchedAction.tsx`): after a save, shows one two-minute action and the strength-now question.
- **Two-minute steps** (`webui/src/features/gym/feel/components/TwoMinutes.tsx`): the steps and the timer for the suggested action.
- **Radio chips** (`Chip.tsx`), **safety note and practice line** (`SafetyNote.tsx`), and **danger-word check** (`lib/safety.ts`), shared with the Feel folder.
- **Shared rules** (`webui/src/features/gym/feel/types.ts`): the feeling families and their words, the needs list, the five strength labels, the check-in schema, and the limits.
- **Summary and repeat rules** (`webui/src/features/gym/feel/lib/checkin-summary.ts`): the totals, the last-seven-days count, the most-often family, and the values for "same as last time".
- **Check-in list rules** (`webui/src/features/gym/feel/lib/checkins.ts`): cleans stored entries and keeps the newest 500.
- **Action rules** (`webui/src/features/gym/feel/lib/calm.ts`): which action suits which family and strength, and the better, same, or worse rule.
- **Server actions** (`webui/src/features/gym/feel/actions/checkin.ts`): `saveCheckInAction` and `deleteCheckInAction`. Both check the session first.
- **Moment action** (`webui/src/features/gym/feel/actions/inner.ts`): `saveMomentAction`, used by the matched action step.
- **Per-user store** (`webui/src/features/gym/feel/lib/store.ts`), backed by the user-data store (`webui/src/features/user-data/lib/user-data-store.ts`).
- **Activity log** (`webui/src/features/activity-log/lib/store.ts`): receives an "Emotion check-in" entry per save.

## Server and browser split

- **Browser:** the form, the chip choices, the save hint line, the summary line, and the history's open and closed rows. The danger-word check runs on the trigger and need text.
- **Server:** checks the session, checks the check-in with the schema (the word must belong to the chosen family), saves it at the top of the list, writes the activity entry, and returns the saved entry.
- **Why it matters:** the "now" time is taken on the server so the first screen and the summary agree with the server's clock (the code keeps the time out of the browser's render).

## Request path

```
Page load
  → server: check session → read check-ins → read "now" once → pass to screen
Save check-in
  → browser: chip choices → server action saveCheckInAction
  → server: check session → check with schema → save at top of list → activity "Emotion check-in"
  → browser: shows "Saved. Well done for noticing." and the matched action
Matched action, strength now
  → browser: pick strength → server action saveMomentAction(family, action, change, before, after)
  → server: check session → store moment → browser shows the "said" line for the change
Delete (two taps)
  → browser: deleteCheckInAction(id or all) → server: remove entries → remove activity entries
```

## Connections to other apps

- **Feeling patterns** reads the check-in history (for counts, common feelings and needs, and strength over four-week windows) and the moments saved here.
- **Feel** and **Feeling patterns** link here.
- **Activity log** receives "Emotion check-in" entries and loses them on delete.

## AI and external calls

- **No AI model is called** by this app. The check-in files do not import AI code.
- **No external service** is called.
- **Danger-word check** runs in the browser and shows a safety note. Nothing is sent for it.
- **On failure:** the person sees "Could not save. Your answers are kept. Try again." (server) or "Something went wrong. Your answers are kept. Try again." (browser); the answers stay on the form. Nothing comes back from a model.
- **eu-compliance-review applies:** the check-in holds personal emotional data and free text (trigger and need). Review the consent notice, retention, and access.

See also the project architecture in [../../../webui/architecture.md](../../../webui/architecture.md).
