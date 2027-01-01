# Exercise timers: data

## Stored records

The timer itself stores nothing while it runs. Data is written only when the person saves minutes. Three places are written.

### 1. Movement entry (Body record, per user)

- **Storage:** the per-user Body file "body" in the app data folder under the user-data area (`DATA_DIR/user-data`, or `USER_DATA_DIR` if set), inside the folder for the signed-in username. It sits in the list called "moves".
- **Owner key:** the username from the session.
- **Written:** once per successful save.
- **Order:** newest first. Capacity 1000.

Fields written by this app:

- **id:** text. A random identifier. Required. Set by the server.
- **date:** text, "YYYY-MM-DD". The day chosen by the browser's local date. Required.
- **kind:** text. One of "walk", "cardio", "strength", "mobility". The routine's kind: stretch routines are "mobility", the strength circuit is "strength", the walk and run and rounds routines are "cardio".
- **minutes:** whole number from 1 to 600. Required. Minutes rounded from the elapsed time.

Other fields in the movement model (exercise, sets, reps) are optional and are not set by this timer.

### 2. Recovery log (per user)

- **Storage:** the recovery log file (see `../body-and-recovery/data.md`).
- **Written:** the minutes are added to the training minutes for the same date. The total is capped at 1440 and cannot go below zero.
- **Field written:** sessionMinutes (whole number from 0 to 1440).
- **Effect:** the recovery log's "load" (minutes times effort) and the weekly load totals change with these minutes.

### 3. Activity entry (activity log)

- **Written:** once per successful save.
- **Fields:** key "body-move:" followed by the movement's identifier, label "Movement session", area "body", source "tools", proof "self", day as the chosen date, minutes as saved.
- **Removed:** when the movement is deleted from its own screen (not part of this timer).

## Example

> Example (made-up values): a save of 12 minutes for "Rounds, 3 × 2 minutes" on "2027-01-01". The Body record gets one movement: id "ex-move-1", date "2027-01-01", kind "cardio", minutes 12. The recovery log for that day gains 12 training minutes. The activity log gets one "Movement session" entry with 12 minutes.

## Lifecycle

- **Created:** on a successful save.
- **Changed:** training minutes for a day change when a movement is added or removed.
- **Deleted:** movements are removed from the Body record by their own screen, which also takes back the day's minutes and removes the activity entry. This timer does not delete anything.
- **Exported:** not from this screen.
- **Old records:** the movement list keeps the newest 1000 entries.

## Links to other apps' data

- **Recovery log** (see `../body-and-recovery/README.md`) receives the training minutes.
- **Activity log** (see `../activity-log/README.md`) receives the "Movement session" entries.
