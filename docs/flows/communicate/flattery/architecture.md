# Flattery Trainer: architecture

## The parts

- **Route page**: `webui/src/app/(authenticated)/communicate/flattery-trainer/page.tsx`. Server component. Sets the page title and wraps the client page in `ToolSessions` (`webui/src/features/sessions/components/tool-sessions.tsx`) with tool id `practice.flattery-trainer` and label "moment".
- **Client page**: `webui/src/features/practice/flattery-trainer/components/FlatteryTrainerPage.tsx`. Client component. Owns the session (the scenario, the messages, the draft, the report, the previous report), the three request states (start, reply, report), focus management, and the views.
- **Setup card**: `components/SetupCard.tsx`. Client component. Two choice groups (who, and how they take praise), the optional real-moment text box, and the start button.
- **Report card**: `components/ReportCard.tsx`. Shows the report: the score, the four score parts, "What worked", "What fell flat", the stronger line, the focus for the retry, the other person's thoughts, and the AI notice.
- **Server actions**: `webui/src/features/practice/flattery-trainer/actions/index.ts`. Three functions: `startScenarioAction`, `replyAction`, `reportAction`. Each checks its input, calls the model, and returns an `ActionResult`.
- **Schemas and contracts**: `lib/schemas.ts`. The setup, scenario, message, reply and report schemas (zod), the limits (`MAX_TURNS = 6`, `MAX_MESSAGE = 600`), and the order of the report fields.
- **Prompts**: `lib/prompts.ts`. Three fixed instructions: invent the moment, play the other person, and coach.
- **Score helpers**: `lib/score.ts`. Pure logic: the overall score (the average of the four parts, to one decimal), the change from the last try ("+2", "-1", "same"), the four part labels, and the feeling labels.
- **Stronger line helper**: `lib/retry.ts`. Trims the coach's stronger line to the message limit, for the retry.
- **Activity helper**: `webui/src/features/practice/communication/log.ts` (`logDone`, `shortHash`).

## Server and browser split

- **Browser**: the session (which holds the conversation and the report), the draft, the focus, the two-step "New moment", and the comparison with the previous report. The browser sends the scenario and the whole conversation with each call.
- The server turns that conversation into the text the model reads (one line per message, prefixed with "You" or the other person's name).
- **Server**: the three model calls, the identity check, and the activity record. The server does not store the conversation. Each call sends the scenario and the conversation it needs, and the server keeps nothing between calls.
- **Why it matters**: the conversation is sent to the model on every turn, so the model always sees the full (short) history. Nothing is stored on the server, so "New moment" removes the conversation from the person's account immediately.

## Request paths

```
Start the conversation
  → startScenarioAction → identity check → zod check of the setup
  → model call (light tier, temperature 0.9) → the scenario
  → browser stores a new session with a new attempt id, no messages

Send a line
  → replyAction → identity check → zod check (history up to 12 messages, line up to 600 characters)
  → model call (light tier, temperature 0.7) → the other person's private thought, feeling, and spoken reply
  → browser appends the person's line and the reply (with feeling and thought)

Finish and get coaching
  → reportAction → identity check → zod check (at least two messages)
  → model call (complex tier, temperature 0.3, fields in a fixed order)
  → the overall score is computed in the browser from the four parts
  → logDone writes the activity record (key from a hash of the conversation)
  → browser stores the report and focuses it

Try again with this line / Start the moment fresh
  → clears requests → new attempt id, same scenario, the current report kept as "previous"
```

Note: the reply and report requests carry an attempt id. The server schema drops it. The browser uses it to ignore an answer that arrives after "New moment" or a retry (a late reply is not shown in a newer conversation).

## Connections to other apps

- **Activity log**: one record per coaching report (area `people`, proof `measured`, label "Compliment practice").
- **Master subject**: the learner's master subject is left out on purpose. The actions pass `masterSubject: null` to the model, so the moment is not steered off topic (as the action header says).
- Shares the practice form style (choice groups and a start button) with other Communicate apps, but no code beyond the shared components.

## AI and external calls

- **Invent the moment** (light tier, temperature 0.9): sends a new variation id, the relationship, the difficulty, and the real-moment text (or "Not given: invent one"). Returns a title, a situation (20 to 900 characters), the other person's name and role, two to four details worth praising, a private temperament note, and an opening line that does not ask for praise.
- **Play the other person** (light tier, temperature 0.7): sends the moment's details, the conversation so far, and the person's new line. Returns the other person's private thought (written first), how the line landed (warmed, neutral, or suspicious), and a reply of one to three sentences.
- **Coach the conversation** (complex tier, temperature 0.3): sends the moment's details and the whole conversation. Returns: what worked (up to 3), what fell flat (up to 3), the person's weakest line quoted exactly, a better line, a next focus, four scores from 0 to 10, and how the conversation left the other person. The reasoning fields come first, and the scores and the final feeling come last.
- **What user data is sent**: the real-moment text (up to 800 characters), the person's lines (up to 600 characters each), and the whole conversation. The setup card says: "What you type here and in the chat is sent to your AI model."
- **What the person sees on failure**: the error message with "Your choices are kept." (setup), or "Your conversation is kept." (coaching). The setup and chat keep their text.
- **eu-compliance-review applies**: personal text goes to the model, and the activity record holds a hash, not the text.

## Open questions

- The report order is fixed by `REPORT_ORDER` in `lib/schemas.ts`. Whether the model keeps that order was not tested.
- The model tier for the report is "complex", per the action code. The tier's model name was not checked.
