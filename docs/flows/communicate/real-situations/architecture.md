# Real situations: architecture

## The parts

- **Route page**: `webui/src/app/(authenticated)/communicate/real-situations/page.tsx`. Server component. Checks the person (`validateIdentity`), reads the person's path document and saved feedback, picks the active path, and passes the results to the client screen. It is not wrapped in `ToolSessions`.
- **Loading state**: `loading.tsx` in the same folder. Shows "Loading your path and saved feedback…" while the page loads.
- **Library screen**: `webui/src/features/path/situations/components/Situations.tsx`. Client component. Holds the chosen field, the chosen moment (or "own"), and the saved list. Shows the field choice, the moments, the own-situation card, the resume card, and the saved list. When a moment is chosen, it shows the practice screen instead.
- **Practice screen**: `components/Practice.tsx`. Client component. Holds the chat, the draft, the busy step, the failed step (for retry), the result, and the "leaving" confirm.
- **Resume card**: `components/ResumeCard.tsx`. Shows the newest saved feedback as "Where you left off" with "Practise this again".
- **Saved list**: `components/SavedList.tsx`. Lists saved feedback with "Copy better line" and a two-step "Delete".
- **Copy line**: `components/CopyLine.tsx`. A button that copies text and announces "Copied to clipboard.".
- **Feedback text**: `components/FeedbackText.tsx`. Shows one feedback field.
- **Server actions**: `webui/src/features/path/situations/actions.ts`. `replyAction`, `feedbackAction`, `deleteFeedbackAction`. The shared `ask` helper checks the person, the input, the moment, and calls the model.
- **Scenario library**: `webui/src/features/path/situations/scenarios.ts`. Twelve moments in the three fields (medicine, sport, and general) and seven team moments, each with a title, a goal, a role for the AI, an opening line, and a label and example for the person's detail box. `findScenario` looks up a moment by field and id.
- **Resume helper**: `webui/src/features/path/situations/lib/resume.ts`. Finds a saved moment by its title, and the newest saved item.
- **Transcript and saved-list helpers**: `webui/src/features/path/situations/lib/situations.ts`. Builds the transcript sent to the model, cleans stored records, and chooses which saved items to show for the active path.
- **Shapes and limits**: `webui/src/features/path/situations/types.ts` (the limits, the chat schema, the saved-feedback schema, and the result type).
- **Saved store**: `webui/src/features/path/situations/lib/store.ts` (server-only). Reads and writes the saved feedback in the person's own data.
- **Path store and path helpers**: `webui/src/features/path/lib/store.ts` and `webui/src/features/path/lib/paths.ts`. The person's path document and the active path.
- **Field list**: `webui/src/features/path/types.ts` (`PACK_IDS`: medicine, sport, general; and the names and safety notes for each).
- **Activity record**: `webui/src/features/activity-log/lib/store.ts` (`recordActivity`, `removeActivity`).
- **Safety check**: the same local word check as Everyday Conversations, in `webui/src/features/gym/feel/lib/safety.ts` (`suggestsDanger`).

## Server and browser split

- **Browser**: the library, the chat, the draft, the busy and error state, the two-step leave, and the copy buttons.
- **Server**: the three actions, the identity check, the path lookup, the model calls, the saved-feedback write, and the activity record.
- **Why it matters**: the chat is sent with each call and is not stored. Only finished feedback is saved, and the server writes it. The person's path is read on the server, so the field and goal are added to the model's instructions without the browser sending them.

## Request paths

```
Page load
  → page.tsx: validateIdentity → readPaths → activePath → readSaved (falls back to null)
  → Situations gets the path (field, goal, pack), the saved list, and a flag if the saved list failed to load

Send a line
  → replyAction → ask(): validateIdentity → zod check (talkSchema) → findScenario (or own situation)
  → readPaths (the path field, only if the path's field is this pack)
  → getLlmForCurrentUser → model call → { reply, safetyConcern }
  → browser appends the reply and sets the safety flag if needed

Get feedback
  → feedbackAction → ask() → model call → { wentWell, changeOne, betterLine, safetyConcern }
  → if no safety concern: updateSaved (keeps newest 30) and recordActivity (key path:situation:<id>)
  → browser shows the feedback; the saved item is added to the list if the save worked

Delete saved feedback
  → deleteFeedbackAction → validateIdentity → remove by id → removeActivity
```

Note: the chat's own checks run inside `ask`, which returns an error object for any failure. The page then shows "The AI could not answer. Your text is kept." for model or store failures.

## Connections to other apps

- **My Path** (`/path`): the page reads the person's active path for its field and goal. The "make your path" link goes to `/path/map`.
- **Everyday Conversations**: the same kind of practice chat and safety check.
- **Activity log**: one record per finished practice with no safety concern (area `people`, label "Situation practice").

## AI and external calls

- **Reply** (`replyAction`, default tier, temperature 0.7): sends the field name, the learner's path field (only when the path is in the same field), the situation (the moment's title and goal, or "Described by the learner"), who the AI plays, the learner's details, and the conversation. Returns the reply and a safety flag. The instructions say to play the other person realistically and not to coach during the role play.
- **Feedback** (`feedbackAction`, default tier, temperature 0.7): sends the same inputs. Returns what the learner did well, the one change to make, and a better line in the learner's own words. The instructions say never to give a score or a grade and never to promise success.
- **Group moments**: the instructions add a note that the AI plays several teammates, and asks for "Name: words" lines in replies.
- **Shared rules** added to every call: the learner may be a teenager (keep it suitable), every person is invented, no medical, legal or training instructions for a real case, and a safety flag only when the learner seems to be in real danger.
- **What user data is sent**: the situation the learner describes (up to 600 characters), who the AI plays (up to 100 characters), the learner's messages (up to 800 characters each), and the learner's path field and goal. The screen says: "Do not type real names or private details about anyone." and the medicine field says never to type real patient details.
- **What the person sees on failure**: "The AI could not answer. Your text is kept." for model or store failures, or the limit messages. Drafts are kept.
- **eu-compliance-review applies**: personal text goes to a model, and saved feedback is kept on the account.

## Open questions

- The feedback's activity record is written even when the save of the feedback failed (the code catches the save failure and still records the activity). This was read from the code only.
- Whether the path's goal, sent to the model, can contain personal detail was not checked. It is written by the person in the path screens.
