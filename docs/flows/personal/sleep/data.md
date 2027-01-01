# Sleep: data

## Stored records

All of this app's data sits in one per-user file for the Body area. Other Body pages (water, plate habits, movement, self-checks) use the same file, but they are not described here.

### 1. Body record (per user)

- **Storage:** the per-user data file "body" in the app data folder under the user-data area (`DATA_DIR/user-data`, or `USER_DATA_DIR` if set), inside the folder for the signed-in username.
- **Owner key:** the username from the session.
- **Written:** on each night save, night delete, bedtime save, wind-down tick, and experiment action.

This app reads and writes these parts of the record:

- **settings:** the age group and the target bedtime.
  - **age:** text, "adult" or "teen". Required. Default "adult". Set by the person.
  - **bedtime:** text in 24-hour "HH:MM" form, or null. Optional. Set by the person.
- **nights:** a list of nights, newest first. Capacity 400.
  - **date:** text, "YYYY-MM-DD", the morning the person woke up. Required. Cannot be after today's device day. One night per date. Set by the person.
  - **bed:** text, "HH:MM". Required. Set by the person.
  - **wake:** text, "HH:MM". Required. Set by the person.
  - **quality:** whole number from 1 to 5, or null. Optional. Set by the person.
  - Hours are not stored. They are calculated from bed and wake.
- **windDown:** a list of days with their ticked steps. Capacity 400 (one per day).
  - **date:** text, "YYYY-MM-DD". Required.
  - **ids:** a list of step identifiers from the five steps: "screens", "lights", "room", "tomorrow", "calm". Set by the person.
- **experiment:** the running experiment, or null.
  - **id:** text. One of "no-phone", "same-wake", "no-late-caffeine", "wind-down".
  - **start:** text, "YYYY-MM-DD". The day the experiment started.
  - **done:** a list of dates, "YYYY-MM-DD". Holds the last 31 completed days.

### 2. Recovery log copy (per user)

- **Storage:** the recovery log file (see `../body-and-recovery/data.md`).
- **Written:** when a night is saved, the night's hours are copied to the same date in the recovery log. When a night is deleted, the copied hours are cleared for that date. If that leaves the day empty, the day's entry is removed.
- **Field written:** sleepHours (number from 0 to 24).

### 3. Activity entry (activity log)

- **Written:** once per night save, with the key "body-sleep:" followed by the night's date, label "Sleep log", area "body", source "tools", proof "self", on the night's date.
- **Removed:** when that night is deleted.

## Example

> Example (made-up values): a night logged on "2027-01-01" with bed "23:00", wake "06:30", quality 4, and bedtime setting "22:30" for reminders. Hours shown: 7.5. The recovery log for that date gets sleepHours 7.5.

## Lifecycle

- **Created:** the first night save creates the Body record with default settings.
- **Changed:** night saves replace any night on the same date; settings and experiments change as the person acts.
- **Deleted:** a night is deleted with two taps. An experiment is ended with two taps (its start and done list are removed). Nothing else on this page is deleted.
- **Exported:** not from this screen.
- **Old records:** nights beyond 400, and wind-down days beyond 400, are dropped when the record is next written. Done days beyond 31 in an experiment are dropped.

## Links to other apps' data

- **Recovery log:** receives the nights' hours (see `../body-and-recovery/README.md`).
- **Activity log:** receives "Sleep log" entries (see `../activity-log/README.md`).
- **Body basics:** reads the same Body record for its today card and its home page (see `../body-basics/README.md`).
