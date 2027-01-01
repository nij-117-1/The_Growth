# Joke Coach: architecture

## The parts

- **Route page**: `webui/src/app/(authenticated)/communicate/joke-coach/page.tsx`. Server component. Sets the page title and wraps the client page in `ToolSessions` (`webui/src/features/sessions/components/tool-sessions.tsx`) with tool id `practice.joke-coach`.
- **Tab page**: `webui/src/features/practice/joke-coach/components/pages/JokeCoachPage.tsx`. Client component. Holds the active tab and the "handoff" (a joke sent from one tab to another).
- **Work on a joke**: `components/modes/WorkshopMode.tsx`. The review form (the joke box, the optional "Who and where" disclosure, the "No joke yet?" disclosure) and the result area.
- **Practice**: `components/modes/PracticeMode.tsx`. The session setup, the current drill, the attempt box, the feedback, the attempt history, and "Next drill".
- **Saved**: `components/SavedJokes.tsx`. The list of saved jokes with Work on it, Practice telling it, Copy, and Delete.
- **Review result**: `components/ReviewResult.tsx`. Shows the score, the version chain, the stronger version, the review as sections, and the result actions.
- **Save button**: `components/SaveJokeButton.tsx`. Saves one joke through the saved-jokes action and shows "Saving…" then "Saved".
- **Shared layout**: `components/ModeLayout.tsx`. The frame for a mode: the draft controls, the "Stop waiting" button, and the result area that scrolls into view.
- **AI notice**: `components/AiNotice.tsx`. Two fixed lines that say the result is AI-generated.
- **Server actions (model)**: `webui/src/features/practice/joke-coach/actions/index.ts`. Four functions: `generateJokeAction`, `reviewJokeAction`, `practiceCoachAction`, `evaluatePracticeAttemptAction`.
- **Server actions (saved jokes)**: `actions/saved.ts`. `listSavedJokesAction`, `saveJokeAction`, `deleteSavedJokeAction`.
- **Model wrapper**: `lib/generate.ts`. Server-only. Gets the signed-in user's model, makes one structured call, and throws a readable error on failure. It sends no master subject to the model, so a joke is written from the request alone.
- **Prompts**: `lib/prompts.ts`. The instructions for the generate, review, practice and practice-feedback calls.
- **Output schemas**: `lib/schemas.ts`. The zod schema for each model output, and the order rule that puts the reasoning fields before the scores.
- **Input and state types**: `types/index.ts`. Form schemas, request and response types, the joke handoff, the practice session, and the saved-joke schema.
- **Choice text**: `lib/choice.ts`. Turns a form value into the text sent to the model: a chosen value, or a note that tells the model to choose.
- **Labels**: `lib/labels.ts` and `lib/options.ts`. Readable text for the reaction and appropriateness values, and the preset lists.
- **Review text**: `lib/review.ts`. Builds the Markdown review (sections "Fix first", "Keep", "How to tell the stronger version", "More detail") from the review object.
- **Score trail**: `lib/trail.ts`. Keeps the scores of the last eight versions of one joke, and formats them as a chain like "5.5 → 6.8".
- **Saved-joke store**: `lib/saved-db.ts` (server-only) and `lib/saved-rules.ts` (parses the file). One file for all accounts, with each record carrying its owner.
- **Activity helper**: `webui/src/features/practice/communication/log.ts` (`logDone`, `shortHash`). Writes the daily activity record for a practice attempt.
- **Shared result actions**: `webui/src/features/learning/explainer/components/ResultActions.tsx`. The toolbar with "Download" and "Regenerate", and a "Copied to clipboard" notice.
- **Shared custom select field**: `webui/src/features/practice/components/fields/CustomSelectField`. Used by both the Work on a joke form and the Practice form. Each field shows its validation message from the form.

## Server and browser split

- **Browser**: tab state, the handoff, the form values, the drafts, the attempt text, the score trail for the current joke, and the result on screen.
- **Server**: every model call, the identity check, the master-subject check, the saved-joke file writes, and the activity record.
- **Why it matters**: the model key never reaches the browser, and the saved file is written only by the server, under a lock, so two saves at the same time do not overwrite each other. The code says this in the file header of `saved-db.ts`: every write is a read-modify-write under a file lock ending in an atomic write.

## Request paths

```
Write me a joke
  → generateJokeAction → generate() → model call (light tier, temperature 0.8)
  → the joke text is put in the box (writer onSuccess)

Review my joke
  → reviewJokeAction → generate() → model call (temperature 0.5)
  → the browser stores the result and the score trail (nextTrail)

Start practice session / Next drill
  → practiceCoachAction → generate() → model call (light tier, temperature 0.5)
  → the browser stores the new drill (and the follow-up from the last attempt, for "Next drill")

Submit attempt for feedback
  → evaluatePracticeAttemptAction → identity check → generate() → model call (temperature 0.3)
  → logDone writes a daily activity record (hashed key; no attempt text in the key)

Save joke
  → saveJokeAction → identity → subject check → record with id, owner, subject, time → insertSavedJoke (locked write)

Saved tab load
  → listSavedJokesAction → identity → subject scope → read file → filter by owner and subject → newest first

Delete saved joke
  → deleteSavedJokeAction → identity → subject scope → locked read-modify-write
```

Handoff: the tab page keeps one handoff record `{ to, joke, id }`. A tab shows it only when `to` matches its own name. Picking a tab by hand clears the handoff, so an old joke is not applied again.

## Connections to other apps

- **Executive EQ** uses the same custom select field component for its setup form.
- **Activity log**: a practice attempt writes one record (area `craft`, label "Joke delivery practice").
- **Master subject**: saved jokes are kept for the active master subject. A person with no active subject cannot save. Reviews and drills do not use the master subject (`masterSubject: null` in the generate wrapper).

## AI and external calls

- **Generate a joke** (light tier, temperature 0.8): sends the topic, the style, the audience, and a random variation id. Returns a joke, setup, punchline, humor type, and a difficulty from 1 to 5.
- **Review a joke** (default tier, temperature 0.5): sends the joke, the audience, the venue, and the rewrite goal. Returns the review, a stronger version, changes made, delivery tips, risks, a backup punchline, four 0 to 10 scores (humor, originality, delivery, overall), an appropriateness level, and a predicted room reaction.
- **Practice drill** (light tier, temperature 0.5): sends the skill level, the practice focus, the person's joke (optional), the session goal, and, for "Next drill", the last drill, the last attempt, and the feedback. Returns the exercise, instructions, a joke, the drill prompt, success criteria and next steps.
- **Practice feedback** (default tier, temperature 0.3): sends the drill, the success criteria, the joke, the levels, and the attempt. Returns strengths, gaps, feedback, the next focus, and a 0 to 10 score.
- **Shown on failure**: each action returns a readable message, and the screen shows it. Drafts are kept. Where on the screen the message appears, for each case, was not traced in this pass.
- **What user data is sent**: the joke text, the attempt, the topic and audience choices, and the session goal. The screens say so: "The text you enter is sent to an AI model to make this result." and "The joke it writes is AI-generated. Read it and edit it before you use it as yours."
- **eu-compliance-review applies**: personal text is sent to a model, and saved jokes are kept on the account.

## Open questions

- The reasoning fields come first in the review and feedback schemas (`lib/schemas.ts`), which the code says is on purpose. Whether the model follows the order was not tested.
- The per-minute AI limit applies to each call through `getLlmForCurrentUser`. The limit value was not read.
