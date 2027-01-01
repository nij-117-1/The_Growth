# Negotiation: data

The negotiation keeps its live state in the person's tool session for `practice.negotiation` (stored on the server for the signed-in account), with a fallback to this device's browser storage when the server cannot be reached. Progress is kept on this device and, only if the person turns it on, a summary of each finished negotiation is kept on the account. The keys below are the names in the code.

## Stored records

### Form values

- Name: `practice.negotiation.form.v2`.
- Fields: `difficulty` (`random`, `beginner`, `intermediate`, `advanced`), `stakes` (`random`, `low`, `medium`, `high`), `domain` (text, 1 to 100 characters), `opponent_style` (text, 1 to 100 characters), `user_context` (text, up to 1000 characters). Every choice defaults to `random` except the two text fields, which have a check on length.

### Live negotiation (session)

- Name: `practice.negotiation.session.v2`.
- Owner key: the signed-in account, through the tool session `practice.negotiation`.
- Write frequency: each message, draft change, coach review and the report.
- Fields:
  - `scenario` (object): the brief, with `id` (text), `title`, `context`, `your_role`, `your_goal`, `your_constraints`, `opponent_role`, `opponent_goal`, `opponent_constraints`, `key_issues` (list of text), `starting_stance_opponent` (text), `your_walk_away` (text, optional), and the settings used: `difficulty`, `stakes` (low, medium or high), `domain` and `opponent_style`.
  - `history` (list): the conversation. Each item has `role` (`user` for the person, `opponent` for the opponent) and `message` (text).
  - `log` (list): the chat messages shown on screen, each with `role` (`user` or `assistant`) and `content` (text).
  - `reviews` (list): coach reviews. Each has `id`, `draft` (the text reviewed), `createdAt` (date-time text), and `review` (see below).
  - `draft` (text): the message the person is writing, not yet sent.
  - `finalOutcome` (text): the outcome the person typed when finishing.
  - `complete` (true or false): whether the talk is finished.
  - `report` (object or empty): the session report (see below).
  - `position` (object or empty): the opponent's latest internal position: `satisfaction` (0 to 10), `willingness_to_concede` (`high`, `medium` or `low`), `concessions_made` (list of text), and `key_demands` (list of text). Kept in the session; not shown as the opponent's speech.

### Coach review (inside reviews)

- `tactics_used` (list of text), `what_worked` (list of text), `what_to_change` (list of text), `suggested_rewrite` (text), `coach_message` (text), `effectiveness_rating` (whole number from 1 to 10).

### Session report (inside the session)

- `overall_score` (whole number from 0 to 100).
- `scores_by_category` with six whole numbers from 0 to 10: `preparation`, `communication`, `strategy`, `listening`, `problem_solving`, `flexibility`.
- Moments: each with `you_said`, `try_instead` and `why` (text). The rest of the report fields were not read in full.

### Progress list (this device)

- Name: `practice.negotiation.history.v1`.
- Limit: 30 entries, newest first (`MAX_HISTORY`). Finishing the same negotiation again replaces its entry.
- Fields of each entry: `scenarioId` (text), `title` (text), `domain` (text), `difficulty` (`beginner`, `intermediate` or `advanced`), `score` (whole number from 0 to 100), `reviewCount` (whole number), `endedAt` (text), and `categories` (the six category scores, optional). The person's outcome text is not in this list.

### Account copy (optional, on the account)

- Name: `people.history.negotiation`, with an on/off flag.
- Stored under the people history store (`features/people/lib/store.ts`), per signed-in account.
- Kept only when the person turns the save on. The item holds `id`, `title` (up to 200 characters), `domain` (up to 100 characters), `difficulty`, `score`, `reviewCount`, `endedAt` (up to 40 characters) and the optional `categories`. The outcome text is never copied.
- Up to 50 items (`MAX_ITEMS`).

## Example (made-up values, for illustration only)

Example progress entry:

- `scenarioId`: "scenario-example-1"
- `title`: "Example: ask for a raise"
- `domain`: "Pay"
- `difficulty`: "intermediate"
- `score`: 72
- `reviewCount`: 3
- `endedAt`: "2027-01-02T12:00:00.000Z"
- `categories`: preparation 8, communication 7, strategy 6, listening 7, problem_solving 7, flexibility 6

## Lifecycle

- Created: the session when a negotiation starts; a progress entry when the negotiation is finished.
- Changed: the session at each message and review; a progress entry when the same negotiation is finished again (replaced).
- Deleted: "New negotiation" starts a new session (the old one is dropped); "Clear progress list" empties the progress list. The account copy is removed when the person clears it (not confirmed in the files read).
- Exported: not in the files read.
- Old records: older versions of these keys (`.v1`, `.v2` form and session) are ignored by the code, which says so in its comments ("older saves are ignored").

## Links to other apps' data

- The account copy is the same store as the Executive EQ history (`people.history`), but under its own kind ("negotiation").
- Trends across scored sessions are computed from the account copy by `categoryTrends` in `features/people/lib/model.ts`.
