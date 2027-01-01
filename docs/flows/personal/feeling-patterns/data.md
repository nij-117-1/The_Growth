# Feeling patterns: data

## Stored records

This page reads from two stores and writes to one of them. Both stores sit in the app data folder under the user-data area (`DATA_DIR/user-data`, or `USER_DATA_DIR` if set), inside the folder for the signed-in username.

### 1. Calm record file (per user, "gym.feel.inner")

This file has four lists. The page reads all four and writes three of them (moments, ratings, notes).

**a) Moments** (read; deleted here)

- **Owner key:** the username from the session.
- **Written by:** the wait screen and the matched action after a check-in (see those apps).
- **Capacity:** 500.
- Fields:
  - **id:** text. Required. Set by the server.
  - **createdAt:** text, an ISO time. Required. Set by the server.
  - **family:** text or null. One of the feeling families, or null for a wait.
  - **action:** text. One of "breathe", "ground", "unhook", "wait", "kind", "reach", "savour".
  - **change:** text. One of "better", "same", "worse".
  - **before:** whole number from 1 to 5, or null.
  - **after:** whole number from 1 to 5, or null.

**b) Ratings** (read; written; deleted here)

- **Written:** once per save. A new rating in the same calendar month replaces the earlier one.
- **Capacity:** 60.
- Fields:
  - **id:** text. Required. Set by the server.
  - **createdAt:** text, an ISO time. Required. Set by the server. Used to find the month.
  - **scores:** a list of exactly five whole numbers, each from 1 to 5. Required. Set by the person. One per statement, in order.

**c) Notes** (read; written; deleted here)

- **Written:** once per save.
- **Capacity:** 200. The page shows the ten newest.
- Fields:
  - **id:** text. Required. Set by the server.
  - **createdAt:** text, an ISO time. Required. Set by the server.
  - **text:** text, 1 to 1000 characters after trimming spaces. Required. Set by the person.

**d) Bounce-back entries** are in the same file but are not read by this page.

### 2. Check-in file (per user, "gym.feel.checkins", read only here)

- **Written by:** the emotion check-in screen.
- **Read here for:** counts of feelings and needs, the most common family and weekday, and the average strength in two four-week windows.
- Fields read: createdAt, family, feeling, intensity, need (see `../emotion-check-in/data.md`).

### 3. Activity entries (activity log)

- **Notes:** one entry per saved note, with the key "notes:" followed by the note's identifier, label "Weekly noticing", source "gym", area "discipline", proof "self". Removed when the note is deleted.
- **Ratings:** no activity entry.
- **Moments:** deleting all moments removes their activity entries; the activity entries themselves are written by the apps that save moments.

## Example

> Example (made-up values):
>
> - A note: id "ex-note-1", createdAt "2027-01-01T07:40:00.000Z", text "I go quiet when I am worried."
> - A rating: id "ex-rating-1", createdAt "2027-01-01T07:45:00.000Z", scores [3, 4, 3, 2, 4]. Shown as "About half the time", "Often", "About half the time", "Sometimes", "Often".

## Lifecycle

- **Created:** notes and ratings are created by the person on this page. Moments and check-ins are created on their own screens.
- **Changed:** a rating is replaced by a new one in the same month. Notes and moments are not edited.
- **Deleted:** single notes, all moments, all ratings, and single moments are deleted on this page with two taps.
- **Exported:** not from this page.
- **Old records:** the lists keep their capacities (500 moments, 60 ratings, 200 notes). Older items are dropped when the file is next written.

## Links to other apps' data

- **Emotion check-in** supplies the check-in file (see `../emotion-check-in/README.md`).
- **Wait ten minutes** and the matched action on **Emotion check-in** supply moments (see `../wait-ten-minutes/README.md`).
- **Activity log** (see `../activity-log/README.md`).
