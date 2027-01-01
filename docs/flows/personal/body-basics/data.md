# Body Basics: data

## Stored records

### 1. Body document (`body`)

- Storage: one per-user JSON file, namespace `body`, in the user-data folder under `DATA_DIR`.
- Owner key: the username from `validateIdentity()`.
- Written by: the Body page (water, plate habits, movement, checks, settings, delete). The same file also has server actions for sleep nights, wind-down ticks and the experiment. Those actions are called from the Sleep page, which was not read for this document.
- Read by: this page, Sleep, Exercise Timers (movement through `addMoveAction`), and the readiness path.
- Write frequency: each tap on water, plate habits, and each logged movement, check or night. Typical use: several writes a day.
- Limits: 400 days of nights, water, plate, checks and wind-down entries (the newest kept). Up to 1000 movement entries (newest first).

Top-level fields (from `BodyDoc` in `webui/src/features/body/types.ts`):

- `settings`: `age` and `bedtime`.
- `nights`: list of sleep nights.
- `experiment`: one experiment in progress, or none.
- `water`: list of water counts by day.
- `plate`: list of plate habits by day.
- `moves`: list of movement sessions.
- `checks`: list of five-minute checks.
- `windDown`: list of wind-down ticks by day (used by the Sleep page).

Fields of each list item:

- **Settings** (`age`, `bedtime`):
  - `age`: text, one of `adult` ("18 or over") or `teen` ("13 to 17"). Required. Set by the person.
  - `bedtime`: time text as HH:MM (24 hour), or empty. Optional. Set by the person on the Sleep page.
- **Sleep night** (`date`, `bed`, `wake`, `quality`):
  - `date`: day text YYYY-MM-DD, the day the person woke up. Required. Set by the person. Cannot be after today.
  - `bed` and `wake`: time text HH:MM. Required. Set by the person. The hours are worked out from them, rounded to the quarter hour, and may cross midnight.
  - `quality`: whole number 1 to 5, or empty. Optional. Set by the person (the schema allows it; the screen that sets it was not read).
- **Water** (`date`, `glasses`): day text; whole number 0 to 30 (the server limit). Set by the person through the stepper.
- **Plate** (`date`, `ids`): day text; a list of habit ids from the four plate habits (`veg`, `wholegrain`, `protein`, `water-first`). Set by the person.
- **Movement** (`id`, `date`, `kind`, `minutes`, `exercise`, `sets`, `reps`):
  - `id`: text, set by the app.
  - `date`: day text. Required. Set from the device day; cannot be more than one day after today.
  - `kind`: one of `walk` ("Walk"), `cardio` ("Run, ride, swim or games"), `strength` ("Strength"), `mobility` ("Stretching"). Required. Set by the person.
  - `minutes`: whole number 1 to 600. Required. Set by the person or by a timer.
  - `exercise`: text up to 40 characters. Optional. Set by the person for strength.
  - `sets`: whole number 1 to 20. Optional. Set by the person for strength.
  - `reps`: whole number 1 to 200. Optional. Set by the person for strength.
- **Check** (`date`, `results`): day text; `results` holds a number per check item (`pushups` 0 to 200 reps, `sit-stand` 0 to 60 times, `walk` 0 to 180 minutes, `toe-reach` 0 to 3, `shoulder-reach` 0 to 3, `squat-hold` 0 to 600 seconds). Each item is optional. Set by the person. One check per day: a second save for the same day replaces it.
- **Wind-down** (`date`, `ids`): day text; a list of step ids (`screens`, `lights`, `room`, `tomorrow`, `calm`), set by `setWindDownAction`. The screen that calls it was not read.

Example (made-up values, labelled "Example"). One movement entry:

```
Example:
{
  "id": "7c1e2b4a-0d3f-4a5b-9c1e-2f6a8b9d0e11",
  "date": "2026-01-10",
  "kind": "strength",
  "minutes": 15,
  "exercise": "Wall push-up",
  "sets": 3,
  "reps": 8
}
```

### 2. Recovery log copies (`path` recovery log, not this app's file)

- Storage: the shared recovery log of the path area (`features/path/lib/store`, `features/path/recovery/lib/recovery`).
- Written by: saving a night writes `sleepHours` for that day. Adding or removing a movement changes `sessionMinutes` for that day by the same minutes. Deleting a night clears `sleepHours` for that day.
- The copy means the person types a fact once. If the copy fails, the main save has already happened and the error is only logged on the server.
- Deleting all Body data does not clear these recovery-log copies (the code says the recovery log has its own delete).

### 3. Activity log entries (shared)

- Written by: a night adds "Sleep log" (key `body-sleep:<date>`); a movement adds "Movement session" (key `body-move:<id>`); a check adds "Body check" (key `body-check:<date>`). Water and plate toggles add none.
- Deleting a night, move or check removes its entry. Deleting all Body data removes entries for all nights, moves and checks.

## Lifecycle

- **Created**: a water tap (today's water record), a plate toggle (today's plate record), a movement save, a check save. A night is created on the Sleep page.
- **Changed**: a later tap on the same day changes that day's record. A check for the same day replaces the earlier one.
- **Deleted**: a movement entry, a check (the latest only, from the page), and all Body data (the whole document is reset to empty, with settings back to adult and no bedtime). Deleting a night is on the Sleep page.
- **Exported**: not checked for this app.
- **Old records**: per-day lists keep the newest 400 days; movement keeps up to 1000 sessions.

## Links to other apps' data

- The readiness rule reads the Body document and the recovery log to choose the "For today" step.
- The AI session steps in My Path receive a pace that uses sleep and check-ins (stated on the page; not traced in this document).
