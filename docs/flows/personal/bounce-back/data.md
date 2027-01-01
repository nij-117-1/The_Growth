# Bounce back: data

## Stored records

### 1. Bounce entry (per user)

- **Storage:** the per-user data file for the "gym.feel.inner" area, in the list called "bounces". The file sits in the app data folder under the user-data area (`DATA_DIR/user-data`, or `USER_DATA_DIR` if set), inside the folder for the signed-in username.
- **Owner key:** the username from the session.
- **Written:** on each save, each try, and each delete. Roughly one write per action.
- **Order:** newest first. New entries are added at the top.
- **Capacity:** the list keeps 200 entries. The oldest are dropped when the list is read or written.

Fields:

- **id:** text. A random identifier. Required. Set by the server.
- **createdAt:** text, an ISO time. Required. Set by the server.
- **happened:** text. "What happened?" Required after trimming spaces. Up to 1000 characters. Set by the person.
- **mine:** text. "What was mine?" Optional. Up to 1000 characters. Set by the person. May be empty.
- **notMine:** text. "What was not mine?" Optional. Up to 1000 characters. Set by the person. May be empty.
- **next:** text. "One small thing to try next". Required after trimming spaces. Up to 1000 characters. Set by the person.
- **result:** text or null. "How it went". Null until tried. Up to 1000 characters when set. Set by the person on a try.
- **triedAt:** text, an ISO time, or null. Null until the person presses "I tried it". Set by the server.

### 2. Activity entries (activity log)

- **Tried:** one entry with the key "bounces:" followed by the entry's identifier, label "Tried again", source "gym", area "discipline", proof "self", dated on the day of the try.
- **Deleted:** the matching entry is removed when the reflection is deleted.

## Example

> Example (made-up values):
>
> - id: "ex-bounce-1"
> - createdAt: "2027-01-01T08:05:00.000Z"
> - happened: "Missed the train and was late for the call."
> - mine: "I set one alarm, not two."
> - notMine: "The station was closed for works."
> - next: "Set two alarms tonight."
> - result: null
> - triedAt: null

## Lifecycle

- **Created:** on save. The entry starts with result and triedAt empty.
- **Changed:** on a try (result and triedAt are set). Entries are not edited otherwise; there is no edit screen.
- **Deleted:** by the person, with two taps. The entry and its activity entry are removed.
- **Exported:** not from this screen.
- **Old records:** the list keeps the newest 200. Older entries are dropped from the file the next time it is read or written.

## Links to other apps' data

- The activity log receives the "Tried again" entries (see `../activity-log/README.md`).
- The reflections are not read by other apps. Checked by reading the Feeling patterns page, which uses moments, ratings, and notes only (see `../feeling-patterns/README.md`).
