# Mastery: architecture

This file lists the parts of Mastery, how a request travels through them, and what leaves the server. For the whole web app, see `../../../webui/architecture.md`.

## Parts

- **Route page** (`webui/src/app/(authenticated)/test-yourself/mastery/page.tsx`): server component. Checks the person, reads the Mastery document, the active My Path path (for the suggested field name) and the active subject, and renders the client app. Passes today's date as a prop.
- **Section layout** (`webui/src/app/(authenticated)/test-yourself/layout.tsx`): sign-in check, subject scope, touch sizes. Shared.
- **App shell** (`webui/src/features/path/mastery/components/MasteryApp.tsx`): client component. Holds the field picker, the "Next step" card, the progress line, the view tabs, and the shared run function that shows busy and error states.
- **Examine view** (`components/Examine.tsx`): the exam screen (questions, answer box, confidence choice at the last question, verdict, the "I disagree" control, the leave control).
- **Hostile room view** (`components/HostileRoom.tsx`): the room screen (turns, reply box, debrief, optional spoken lines, the topic picker).
- **Territory view** (`components/Territory.tsx`): the topic map with level bars, the exam and remove controls, and the add and suggest controls.
- **Mistakes view** (`components/Mistakes.tsx`): open mistakes, and a folded list of fixed ones.
- **Sources view** (`components/Sources.tsx`): the passage list and the add-passage form.
- **Two-tap control** (`components/ConfirmButton.tsx`): a button that needs a second tap for anything that removes data.
- **Shared state blocks** (`webui/src/features/common/components/states.tsx`): the busy banner (`LoadingState`) and the error block (`ErrorState`); and the page heading (`PageHeader`, in `webui/src/features/common/components/page-header.tsx`).
- **Action files**:
  - `webui/src/features/path/mastery/actions.ts`: fields, topics, sources, exams, answers, disputes, mistakes.
  - `webui/src/features/path/mastery/room-actions.ts`: the Hostile room (open, reply, close, leave, dispute).
  - `lib/action-helpers.ts` (server only): the shared checks, the error messages, the `run` wrapper, `changeField` and `readField` (each change is saved inside a file lock).
- **Rules** (pure, tested in plain code):
  - `lib/mastery.ts`: the document shape (`normalizeDoc`), due checks (`isDue`), exam level (`examLevel`), topic choice (`pickTopic`), the level rule (`applyVerdict`), quote matching (`findQuote`), and the source text sent to the model (`sourcesText`).
  - `lib/next-step.ts`: the one "Next step" card and the progress line (`nextStep`, `fieldProgress`, `reasonFor`).
  - `lib/room.ts`: the room's trap turns and `forClient`, which removes the hidden claim before the browser sees it.
- **Model calls**:
  - `lib/examiner.ts`: drafting topics, asking questions, and judging answers.
  - `lib/room-ai.ts`: the room's lines, the confident one's claims, and the debrief.
- **Store** (`lib/store.ts`, server only): reads and writes the `path.mastery` document through the user data store.
- **Types and limits** (`types.ts`): the proof levels, confidence and verdict labels, the room's cast and order, the limits (fields 10, topics 60, sources 8, mistakes 200, text 1500, answer 2000, source passage 8000).
- **Activity log** (`webui/src/features/activity-log/lib/store.ts`): a completed exam and a closed room each add one entry.

## Server and browser split

- **Browser**: the screens, the answer and reply boxes, the confidence choice, and the spoken-line controls. The browser holds the document it was sent, which is stripped of hidden room claims.
- **Server**: every change, every model call, the checks on input and output, and the file lock around each save. The owner always comes from `validateIdentity()`.
- **Why it matters**: the confident one's false claim and its truth are kept on the server until the room closes (`forClient` in `lib/room.ts`). The browser never receives them while the room is open.
- **Why it matters (marking)**: the examiner's verdict is decided on the server, and the level changes only inside the locked save.

## Request paths

```text
Person starts an exam on a topic ("Examine me on my weakest spot", "Examine" on a topic)
  → run(...) in MasteryApp → startExamAction (server action)
      → readField; today's date on the server
      → pickTopic (weakest topic) or the chosen topic
      → examLevel: next level, or a recheck of an earned level
      → askQuestion → examiner call "ask_question" (temperature 0.7), with field, topic, proof level,
        sources (most related first, up to 20,000 characters) and open earlier mistakes (up to 5)
      → changeField: saves the exam with its first question; clears the last result
  → Examine shows the question
```

```text
Person answers a question (Answer / Get the verdict)
  → answerAction
      → answerText check (2000 characters)
      → if more questions are needed: askQuestion with the exam so far → saves the next question
      → at the last question: judge → examiner call "give_verdict" (temperature 0.2; reasoning first, then verdict)
          → applyVerdict moves the topic's level (earned on a second day, a failed recheck drops one level)
          → up to 3 mistakes added; fixed mistakes marked with today's date
          → findQuote: the source quote is kept only when it appears word for word (ignoring case and quotes) in a saved source
          → the exam is cleared; the result is kept as "last"
      → recordActivity: "Mastery exam" entry (area knowledge, proof session)
  → Examine shows the verdict
```

```text
Person disagrees with a verdict ("I disagree", two taps)
  → disputeAction: topic and mistakes go back to how they were before the verdict
  → the activity entry is removed if it had been counted
```

```text
Person enters the Hostile room ("Enter the room")
  → openRoomAction: picks a topic; picks a random trap turn (a turn where the confident one is false)
  → speakLine for the first speaker (the sceptic) → saves the room with its first line
  → HostileRoom shows the turn; the browser gets the room with the hidden claims removed
```

```text
Person replies in the room ("Reply")
  → roomAnswerAction: saves the reply
  → if more turns remain: speakLine for the next speaker (the confident one's line includes a claim)
  → saves the new turn
  → after the last reply the room waits for "Get my debrief"
```

```text
Person closes the room ("Get my debrief" or "End now and debrief")
  → closeRoomAction: debrief (temperature 0.2; reasoning first, then each person's outcome)
  → up to 3 mistakes added to the mistake book
  → the room is cleared; the report is kept with the claims and their truth
  → recordActivity: "Hostile room" entry (area knowledge, proof session)
  → the report shows each person's outcome, the manner note, the next thing to practise, and the claims
```

## The Hostile room cast and turns

- The room has six turns in this order: sceptic, confident one, beginner, sceptic, confident one, beginner (`ROOM_ORDER`).
- Each character has a speaking rate (`CAST`): the sceptic 1, the confident one 1.15, the beginner 0.9.
- One of the two confident-one turns is chosen at random to be false (`trapTurns`). The claim and its truth are stored with the turn and hidden from the browser until the room closes.

## Connections to other apps

- **My Path**: the suggested field name comes from the active path's field.
- **Activity log**: a completed exam and a closed room each add one entry; disputing removes it.
- **Scoreboard, Challenges, Expert Answer, Theoretical Questions, MCQ Generator**: separate apps. None of their data is read here.

## AI and external calls

- **What runs on the server**: every AI call in this app. Each uses the person's configured model (the default tier of `getLlmForCurrentUser`, which is the complex tier; the room and exam calls do not pass a tier).
- **What user data is sent**:
  - Drafting topics: the field name, the topics already listed, and up to 8000 characters of sources.
  - Questions and verdicts: the field, the topic, the proof level and what it requires, up to 20,000 characters of sources (most related first), the open mistakes on the topic (up to 5), the exam so far (questions and the person's answers), and the person's confidence choice.
  - Room lines and debrief: the field, the topic, sources, the room so far (the person's replies included), and for the debrief the notes on the claims.
- **What comes back**: topic titles (10 to 20 asked for); questions (1 to 4 sentences); verdicts, with what went well, gaps, a strong answer (under 150 words), a quote from the sources (empty if none), up to three mistakes, and fixed-mistake ids; room lines and claims; the debrief.
- **What the person sees on failure**: "The AI could not answer. Nothing was lost. Check Settings > AI, then try again." The saved state is not changed. For answers, the saved answer is kept before the next question is asked when possible.
- **Disclosure**: the screens say "Judged by AI, which can be wrong." for verdicts, and "Written by AI, which can be wrong. Proof levels do not change here." for debriefs. The source passages the person pastes are sent to the model.
- **Spoken lines (optional)**: when "Speak each line aloud" is on, the room's lines are read aloud. With server voice set up, each line's text is sent to the server voice endpoint (`/api/voice/speak`, see `webui/src/features/voice/lib/speaker.ts`); otherwise the browser's voice is used.
- **eu-compliance-review applies**: the person's answers, replies, sources and confidence are sent to an AI model and saved in the person's data. Spoken lines may go to a server voice endpoint when enabled.
