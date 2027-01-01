# Emotion check-in: data

## Stored records

### 1. Check-in (per user)

- **Storage:** the per-user data file "gym.feel.checkins" in the app data folder under the user-data area (`DATA_DIR/user-data`, or `USER_DATA_DIR` if set), inside the folder for the signed-in username.
- **Owner key:** the username from the session.
- **Written:** on each save and each delete.
- **Order:** newest first. Capacity: 500. The screen displays the newest 30.

Fields:

- **id:** text. A random identifier. Required. Set by the server.
- **createdAt:** text, an ISO time. Required. Set by the server.
- **family:** text. One of "happy", "sad", "angry", "afraid", "ashamed", "calm", "unsure". Required. Set by the person.
- **feeling:** text, up to 40 characters. Required. Must be one of the chosen family's words (see the word list in `types.ts`). Set by the person.
- **intensity:** whole number from 1 to 5. Required. 1 is "Very mild" and 5 is "Very strong". Default 3 ("Medium"). Set by the person.
- **trigger:** text, up to 1000 characters after trimming spaces. Optional; may be empty. Set by the person.
- **need:** text, up to 200 characters after trimming spaces. Optional; may be empty. Set by the person, from the chips or typed.

### 2. Moment (per user, shared with other Feel apps)

- **Storage:** the "gym.feel.inner" file, list "moments". Set in the same user-data folder.
- **Written:** once per strength-now choice after a save.
- **Fields:** id, createdAt (set by the server); family (the check-in's family); action (the matched action's name, for example "breathe", "ground", "unhook", "wait", "kind", "reach", "savour"); change ("better", "same", "worse"); before (the check-in's strength); after (the strength now, 1 to 5).
- **Capacity:** 500 moments.

### 3. Activity entries (activity log)

- **Saved:** one entry per check-in, key "checkin:" followed by the check-in's identifier, label "Emotion check-in", source "gym", area "discipline", proof "self", on the day of the save.
- **Removed:** when the check-in is deleted, the matching entry is removed.
- **Moments:** the moment save adds its own activity entry labelled "Two-minute calm" (written by the shared moment action).

## Example

> Example (made-up values): a check-in with id "ex-checkin-1", createdAt "2027-01-01T18:30:00.000Z", family "afraid", feeling "Nervous", intensity 3, trigger "Before a meeting", need "Clarity". Followed by a strength-now choice of 2, giving a moment with family "afraid", action "breathe", change "better", before 3, after 2.

## Lifecycle

- **Created:** on save. Saved in the history at the top.
- **Changed:** not edited. There is no edit screen; a mistake is fixed by deleting and saving again.
- **Deleted:** one entry or all entries, with two taps. The matching activity entries are removed. Moments are not removed by this delete; they are removed from the Feeling patterns page.
- **Exported:** not from this screen.
- **Old records:** the list keeps the newest 500 check-ins; older ones are dropped when the list is written.

## Links to other apps' data

- **Feeling patterns** (see `../feeling-patterns/README.md`) reads the check-in list and the moments.
- **Activity log** (see `../activity-log/README.md`) holds the activity entries.
