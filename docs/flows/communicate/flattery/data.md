# Flattery Trainer: data

The app keeps one working record in the account's server session, and writes one daily activity record after each coaching report. Nothing is stored in a separate file, and the conversation never reaches the account's permanent data.

## 1. The saved conversation (server session)

- **Name**: the saved moment and conversation.
- **Storage**: key `practice.flattery-trainer.session.v1` in the account's server session. Outside the session wrapper it would be the browser's local storage.
- **Owner key**: the signed-in account.
- **Write frequency**: on start, on every line, on every reply, on every draft change, on coaching, and on retry or "New moment".

Fields:

- **attemptId**: text (a random id made in the browser). Meaning: identifies this conversation. It changes on every retry, so a late answer is not shown in a newer conversation. Required: yes. Set by: the app.
- **scenario**: the moment (see section 2). Meaning: the situation the person practises. Required: yes. Set by: the model.
- **messages**: a list of messages (see section 3). Meaning: the conversation so far. Up to 12 messages: six lines from the person and six replies from the other person. Set by: the person (their lines) and the model (the other person's replies).
- **draft**: text, up to 600 characters, trimmed when sent. Meaning: the line being written, kept across reloads. Required: no (empty). Set by: the person.
- **report**: the coaching report (section 4), or null. Meaning: the coaching for this conversation. Set by: the model.
- **previous**: the report of the conversation before this one, or null. Meaning: used for the comparison with "from your last try". Set by: the app (copied from the last report when the person retries).

## 2. The moment (scenario)

- **title**: text, 3 to 120 characters. Meaning: the short name of the moment. Shown as the card title. Set by: the model.
- **situation**: text, 20 to 900 characters. Meaning: where the person is and what just happened, written to "you". Set by: the model.
- **person_name**: text, 1 to 60 characters. Meaning: the first name or role of the other person. Set by: the model.
- **person_role**: text, 1 to 120 characters. Meaning: who the other person is to the person. Set by: the model.
- **details**: a list of 2 to 4 texts, each 3 to 240 characters. Meaning: things the person could praise specifically. Set by: the model.
- **temperament**: text, 10 to 400 characters. Meaning: how the other person reacts to praise. Private: it is not shown on screen. Set by: the model.
- **opening_line**: text, 2 to 400 characters. Meaning: what the other person says first. Set by: the model.

Setup choices (sent to the server, not stored on their own):

- **person**: one of "Manager", "Teammate", "Friend", "Partner or family", "Someone you just met". Default "Teammate".
- **difficulty**: one of "Easy: takes praise well", "Medium: a bit modest", "Hard: suspects flattery". Default "Medium: a bit modest".
- **real_situation**: text, up to 800 characters, optional. Meaning: a real moment the person describes (the model builds on it). Set by: the person.

## 3. A message in the conversation

- **role**: "you" (the person) or "them" (the other person).
- **text**: text, 1 to 1200 characters (600 for the person's lines, checked when sent). Meaning: what was said.
- **feeling** (only on the other person's messages): one of "warmed", "neutral", "suspicious". Meaning: how the person's last line landed. Set by: the model.
- **thought** (only on the other person's messages): text, up to 600 characters. Meaning: the other person's private thought about the last line. It is shown only in the report disclosure, after coaching. Set by: the model.

## 4. The coaching report

- **worked**: a list of up to 3 texts. Meaning: what the person did that landed. Empty if nothing did. Set by: the model.
- **fell_flat**: a list of up to 3 texts. Meaning: what sounded generic, overdone, or self-serving. Set by: the model.
- **weakest_line**: text. Meaning: the person's weakest line, quoted exactly. Set by: the model.
- **better_line**: text, 3 or more characters. Meaning: a stronger version of the person's line, in their own voice. Set by: the model.
- **next_focus**: text, 3 or more characters. Meaning: one thing to try on the retry. Set by: the model.
- **specific**, **believable**, **fitting**, **about_them**: whole numbers from 0 to 10. Meaning: the four scores. Set by: the model.
- **landed**: one of "warmed", "neutral", "suspicious". Meaning: how the whole conversation left the other person. Set by: the model.

The overall score is not stored. It is worked out in the browser as the average of the four scores, to one decimal (`lib/score.ts`).

## 5. Daily activity record

- **Name**: activity-log entry for compliment practice.
- **Key**: `practice:flattery:<hash>`. The hash is a short SHA-256 of the conversation text, so no words appear in the key.
- **Fields**: source "practice", area "people", proof "measured", label "Compliment practice", day, and time.
- **Written by**: the coaching action, once per successful report.

## Lifecycle

- **Created**: the session on "Start the conversation". Each line and reply is added to it. The report is added on coaching.
- **Changed**: on each line, reply, draft change, coaching, and retry. A retry keeps the moment and replaces the conversation; the last report moves to `previous`.
- **Deleted**: "New moment" (after its two-step confirm) clears the session. Nothing else removes it. The session is not cleared when the page is left.
- **Exported**: nothing. The conversation and the report are shown on screen only, and the person can copy text by hand.
- **Old records**: the key carries version 1 (`session.v1`). Whether older versions are removed was not checked.

## Links to other data

- The activity log receives one record per report. The master subject is not read by this app (`masterSubject: null` is passed to the model).
