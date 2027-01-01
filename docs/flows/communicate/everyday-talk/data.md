# Everyday Conversations: data

The chat is never stored. The app keeps two lists on the person's account (saved feedback and plans) and writes one daily-style activity record per feedback result. Each list is stored as a JSON file in the person's own data folder: `<USER_DATA_DIR>/<username>/<namespace>.json`, where `USER_DATA_DIR` defaults to a `user-data` folder under the app data folder (`DATA_DIR`).

## 1. The chat (memory only)

- **Name**: the conversation.
- **Storage**: the page's component state in the browser. Nothing is written to the server or the disk.
- **Lifetime**: until the page is left, "Clear and start over", "Start a new conversation", or "Run it again with this line".
- **Sent to the server**: the whole conversation is sent with each reply or feedback request. The server does not keep it.
- **Fields**: the chosen person (one of twelve), the situation (text, up to 600 characters), the "push" setting (true or false), and the messages. Each message has `from` ("you" or "them") and `text`. The person's messages are up to 800 characters; the other person's are up to 1600. The conversation has at most 16 messages (eight each).

## 2. Saved feedback (account, `people.talks`)

- **Name**: saved feedback.
- **Storage**: user data namespace `people.talks`, in the person's data folder (`<username>/people.talks.json`).
- **Owner key**: the username from `validateIdentity()`.
- **Write frequency**: on each save and each delete.
- **Cap**: 50 items. The newest is added to the front, and the list is cut to 50 (the oldest falls off).

Fields:

- **id**: text, up to 64 characters. Meaning: the record's id (a random UUID made on the server). Required: yes. Set by: the app.
- **who**: text, up to 30 characters. Meaning: the person's label, for example "Partner" or "Brother or sister". Required: yes. Set by: the person (their choice on the page).
- **wentWell**: text, up to 600 characters. Meaning: what the person did well, as written by the coach. Required: yes. Set by: the model (saved as sent by the page, cut to 600).
- **tryInstead**: text, up to 600 characters. Meaning: the one change the coach suggests. Required: yes. Set by: the model.
- **sayThis**: text, up to 600 characters. Meaning: one sentence the person could say. Required: yes. Set by: the model.
- **habits**: three true or false values.
  - **asked**: the person asked a question in their lines.
  - **noBlame**: the person did not use "you always" or "you never".
  - **named**: the person said what they feel or need.
  - Meaning: simple word checks on the person's lines, shown as counts over the latest five saved items. The screen calls them "clues", not a grade. Set by: the app.
- **createdDay**: a date, `YYYY-MM-DD`. Meaning: the day it was saved. Required: yes. Set by: the app.

Example (made-up values, labelled "Example"):

```json
{
  "id": "0b7e4c2a-91d3-4f60-8a1e-5d2c9f7b3a10",
  "who": "Manager",
  "wentWell": "You named the workload clearly and asked for a time to talk.",
  "tryInstead": "Say the result you need before the reasons.",
  "sayThis": "I have three projects open, and I need to agree which one moves first.",
  "habits": { "asked": true, "noBlame": true, "named": true },
  "createdDay": "2026-03-10"
}
```

The person's own lines are not stored. They are used once to work out the habits, then dropped (`talkSave` in `people/actions.ts`).

## 3. Plans (account, `people.plans`)

- **Name**: follow-up plans. Shared with the Hard conversation planner.
- **Storage**: user data namespace `people.plans`, in the person's data folder.
- **Owner key**: the username from `validateIdentity()`.
- **Write frequency**: when the person presses "Try it for real: ask me in two days".
- **Cap**: 50 items, newest first.

Fields written by this app:

- **id**: text, up to 64 characters. Set by: the app.
- **about**: text, 1 to 600 characters. Meaning: a short title, here "Try this with my <who>" (the label in lower case, or "person" for "Someone else"). Set by: the app.
- **say**: text, up to 600 characters. Meaning: the suggested line to try. Set by: the app (from the coach's feedback).
- **calm**, **them**, **agree**: text, up to 600 characters, empty for plans made here. Meaning: fields of the Hard conversation planner. Set by: the Hard conversation planner (left empty here).
- **followUpDay**: a date. Meaning: the day to ask how it went (two days after the plan is made). Set by: the app.
- **createdDay**: a date. Meaning: when the plan was made. Set by: the app.
- **doneDay**: a date or empty. Meaning: set when the person says they had the talk. Empty here. Set by: the Hard conversation planner.
- **outcome**: text, up to 1000 characters. Meaning: what happened, written later. Empty here. Set by: the person in the planner.

## 4. Activity record

- **Name**: activity-log entry for conversation practice.
- **Key**: `gym:talk:<hash>`. The hash is the first 16 characters of a SHA-256 of the whole conversation. Asking for feedback twice on the same conversation counts once.
- **Fields**: source "gym", area "people", proof "session", label "Conversation practice", day, and time.
- **Written by**: the feedback action, only when the feedback has no safety concern.

## Lifecycle

- **Saved feedback**:
  - Created by "Save this feedback".
  - Changed: not edited.
  - Deleted: by the delete action, after two presses ("Delete", then "Tap again to delete"). Not undoable.
  - Limit: when the list goes past 50, the oldest item falls off.
- **Plans**:
  - Created by "Try it for real: ask me in two days". The button is disabled after one press for the same feedback ("I will ask in two days"). The flag resets when the chat is restarted, so a new conversation can make another plan.
  - Changed or marked done by the Hard conversation planner, not this app.
  - Deleted by the planner's own delete action, not this app.
- **Chat**: kept in the browser until cleared or the page is left. Not saved.
- **Activity records**: one per conversation with a feedback result and no safety concern.
- **Exported**: none. The person can copy text by hand.
- **Old records**: none. The store has no version in its name, and no migration was found in the files read.

## Links to other data

- **Hard conversation plans** (`people.plans`): this app writes to the same list, and it opens a plan with `?plan=<id>` to fill the situation box.
- **Feel**: the page uses the Feel code, but it stores nothing in Feel's own data.
- **Activity log**: the activity record above.
