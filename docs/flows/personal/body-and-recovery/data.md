# Body and recovery: data

## Stored records

### 1. Daily log (per user, "path.body")

- **Storage:** the per-user data file for the namespace "path.body" (file "path.body.json") in the app data folder under the user-data area (`DATA_DIR/user-data`, or `USER_DATA_DIR` if set), inside the folder for the signed-in username.
- **Owner key:** the username from the session.
- **Written:** on each save, each delete, and each delete-all. Also written by the Body area (sleep hours and training minutes).
- **Order:** newest day first. One entry per date.
- **Keep limit:** 730 days. Entries older than that are dropped on the next save.

Fields:

- **date:** text, "YYYY-MM-DD". Required. Must be a real date and not after the device's day. Set by the person, or by the Body area for its own copies.
- **sleepHours:** number from 0 to 24, or null. Set by the person, or copied from a sleep night.
- **soreness:** whole number from 1 to 5, or null. "Soreness or stiffness". Set by the person.
- **energy:** whole number from 1 to 5, or null. Set by the person.
- **stress:** whole number from 1 to 5, or null. Set by the person.
- **sessionMinutes:** whole number from 0 to 1440, or null. "Minutes of training, practice or work shift". Set by the person, or added by the exercise timer.
- **effort:** whole number from 1 to 10, or null. "How hard did it feel?". Set by the person.
- **pain:** true or false. Set by the person. Default false.
- **note:** text, up to 500 characters after trimming spaces. May be empty. Set by the person.

An entry with every answer empty, no pain, and no note is treated as empty and is not saved by the person's form.

### 2. Activity entries (activity log)

- **Saved:** one entry per save, with the key "body-log:" followed by the date, label "Body check-in", source "path", area "body", proof "self", dated on the entry's date.
- **Removed:** when that day's entry is deleted, and for every entry when all entries are deleted.

### 3. Spreadsheet file (downloaded, not stored)

- **Made:** in the browser from the list shown, when the person presses Download.
- **Name:** "body-log-{today}.csv".
- **Columns:** date, sleep_hours, soreness_1_to_5, energy_1_to_5, stress_1_to_5, session_minutes, effort_1_to_10, pain (yes or no), note.
- **Protection:** text that starts with a formula character is prefixed so a spreadsheet does not run it.

## Example

> Example (made-up values): the day "2027-01-01" with sleepHours 7.5, soreness 2, energy 4, stress 2, sessionMinutes 60, effort 5, pain false, note "Night shift". Guide for that day: "A normal day". Load: 60 × 5 = 300.

## Lifecycle

- **Created:** on the first save for a day, from the person's form, or from a sleep night or training minutes written by the Body area.
- **Changed:** replaced when the same day is saved again. Sleep and training copies change when the Body area changes them.
- **Deleted:** one day at a time (two taps), or all days (two taps). Deleting a sleep night clears only the sleep hours for that day; the entry is removed if nothing else is left on it.
- **Exported:** the spreadsheet file (see above).
- **Old records:** entries older than 730 days are dropped on the next save.

## Links to other apps' data

- **Sleep** writes sleepHours (see `../sleep/data.md`).
- **Exercise timers** writes sessionMinutes (see `../exercise-timers/data.md`).
- **Activity log** holds the "Body check-in" entries (see `../activity-log/README.md`).
- **My Path Today** reads the same entries to choose today's guide (not documented here).
