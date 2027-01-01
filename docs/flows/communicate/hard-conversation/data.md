# Hard conversation: data

## Stored records

### Plans

- Name: `people.plans`
- Storage: per-user JSON under the app data folder (`DATA_DIR`), read and written with the shared user-data store (`readUserData` and `updateUserData`). Source: `features/people/lib/store.ts`.
- Owner key: the identity from `validateIdentity()` on the server.
- Write frequency: each save, each outcome or postpone, each delete.
- Limit: 50 plans (`MAX_ITEMS`). The newest plan comes first in the list.
- Fields:
  - `id` (text, up to 64 characters): unique id. Required. Set by the server.
  - `about` (text, 1 to 600 characters after trimming): what the conversation is about, and with whom. Required. The form will not save without it.
  - `calm` (text, up to 600 characters, may be empty): what the person feels and what helps them stay steady.
  - `them` (text, up to 600 characters, may be empty): what the other person might feel and need.
  - `say` (text, up to 600 characters, may be empty): the person's own words.
  - `agree` (text, up to 600 characters, may be empty): what the person would accept, and what they will do if it goes badly.
  - `followUpDay` (calendar day, format `YYYY-MM-DD`): the day the app asks how it went. Required. The form does not allow a day before today.
  - `createdDay` (calendar day): the day the plan was made. Set by the server.
  - `doneDay` (calendar day, or empty): the day the person said they had the talk. Empty until then.
  - `outcome` (text, up to 1000 characters, may be empty): the private note on what happened. Optional.

### Activity-log entry (written to the shared log, not stored here)

- Key: `tools:hard-talk:` followed by the plan id.
- Source "tools", area "people", proof "self", label "Had a hard conversation".
- Written when "I had the talk" is pressed. Removed when the plan is postponed or deleted.
- The label is fixed; nothing the person wrote is sent to the log.

## Example (made-up values, for illustration only)

Example plan:

- `id`: "plan-example-1"
- `about`: "My flatmate and the cleaning"
- `calm`: "Nervous. I will breathe out slowly and not start late at night."
- `them`: "Tired after shifts. Wants to feel they are not being blamed."
- `say`: "When the dishes stay overnight I feel stuck. Can we agree a time?"
- `agree`: "A rota for two weeks. If it gets heated, I will ask to stop and come back tomorrow."
- `followUpDay`: "2027-01-03"
- `createdDay`: "2027-01-01"
- `doneDay`: null
- `outcome`: ""

## Lifecycle

- Created: when the person saves a new plan. The example can fill the form, but nothing is saved until "Save plan".
- Changed: when the person edits a plan and saves; when the person saves an outcome note; when the person presses "Not yet" (the follow-up day moves two days later and the done day is cleared).
- Deleted: when the person confirms a delete (two taps).
- Exported: the page offers print only. No export file is created by this app.
- Old records: a stored plan that does not match the schema is dropped when read (`validItems`), so it does not show.

## Links to other apps' data

- None read. Rehearsal (Everyday Conversations) opens with the plan id in the address (`?plan=`), so that app can read the plan; that app's reading was not checked here.
