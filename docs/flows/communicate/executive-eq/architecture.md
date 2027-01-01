# Executive EQ Simulator: architecture

## The parts

- **Route page**: `webui/src/app/(authenticated)/communicate/executive-eq/page.tsx`. A server component. It sets the page title and wraps the client page in `ToolSessions` (`webui/src/features/sessions/components/tool-sessions.tsx`), so the app's state is kept per signed-in account.
- **Client page**: `webui/src/features/practice/executive-eq/components/pages/ExecutiveEqPage.tsx`. Client component. Owns the state machine: setup view or meeting view, the three in-flight requests (start, coach, NPC turn), the hint, and the progress list.
- **Setup form**: `components/setup/SetupForm.tsx`. Five choice fields (four custom-select fields and the role and industry pair inside a disclosure) built on react-hook-form.
- **Meeting board**: `components/results/ExecutiveEqBoard.tsx`. Shows the scene header, the grade strip, the conversation, the reply box, and the suggested reply. Receives everything as props.
- **Coach panel**: `components/results/CoachFeedbackPanel.tsx`. Shows the latest coach review beside the chat.
- **Debrief panel**: `components/results/DebriefPanel.tsx`. Reads the grade history and shows a trend word (improving, steady, slipping).
- **Grade trail**: `components/results/GradeTrail.tsx`. A row of small grade chips, oldest first.
- **Server actions**: `webui/src/features/practice/executive-eq/actions/index.ts`. Four functions: `startScenarioAction`, `turnAction`, `evaluateResponseAction`, `hintAction`. Each checks the input with zod, calls the model on the server, and returns an `ActionResult`.
- **Model wrapper**: `lib/generate.ts`. Server-only. Gets the signed-in user's model and makes one structured call through `runStructured`.
- **Prompts and output schemas**: `lib/signatures.ts`. Server-side instructions and the zod output schemas for each call.
- **Shared types and limits**: `types/index.ts`. Zod schemas for the form, requests and responses, and the session and grade types.
- **Option lists**: `lib/options.ts`. The preset labels and the one-line help text shown under each preset.
- **Scenario context helpers**: `lib/context.ts`. Builds the text passed to the coach and the NPC (the character sheet and the meeting context).
- **Debrief logic**: `lib/debrief.ts`. Pure logic for the trend word.
- **Account history**: `webui/src/features/people/components/use-history.ts` (client hook), `webui/src/features/people/components/SaveToggle.tsx`, and `webui/src/features/people/lib/store.ts` (server store, kind `executive-eq`).
- **Activity record**: `webui/src/features/activity-log/lib/store.ts` (`recordActivity`), called from the coach action.

## Server and browser split

- **Browser**: all screen state, the draft, the confirm dialogs, and the request state of each action (the shared hook `useToolRequest`, `webui/src/features/learning/explainer/hooks/useToolRequest.ts`). The session and the progress list are kept with `usePersistedState`. Inside `ToolSessions` that storage is the server session for the account. Outside it, the browser's local storage.
- **Server**: every model call, the identity check, the account-history write, and the activity record. The browser never calls the model and never sends the model API key.
- **Why it matters**: the person's replies and the coach's feedback are sent to the model, so the split keeps the key on the server and makes sure every request is tied to the signed-in account.

## Request path

```
Setup form submit
  → startScenarioAction (server action)
  → zod check of the form values → generate()
  → getLlmForCurrentUser: identity check, per-minute AI limit, model profile
  → model call (structured, one tool) → returns scenario
  → browser stores the new session (server session) → meeting view

"Say it"
  → handleSubmitToNpc → turnAction
  → model call → NPC line and the scene as it now stands
  → browser appends the reply and the NPC line to the log

"Ask coach"
  → handleSubmitToCoach → evaluateResponseAction
  → model call → grade, status impact, strengths, flaws, rewrite, tip
  → browser stores the review, adds a grade entry, and calls account.add
  → activity record written once per day

"I'm stuck"
  → handleRequestHint → hintAction → one suggested reply
  → shown as a suggestion only; not sent
```

Note: the identity check for the model calls happens inside `getLlmForCurrentUser` (`webui/src/features/ai/lib/llm.ts`), before the call. `evaluateResponseAction` calls `validateIdentity()` a second time, after the model call, to write the activity record. Both were read from the code, not run.

## Connections to other apps

- **Hard conversation** and **Negotiation** share the people account-history store (`people.history.<kind>`). This app uses kind `executive-eq`. Negotiation uses kind `negotiation`.
- **Activity log**: each daily coach review adds one activity record with area `people` and label "Leadership conversation practice".
- The setup view offers the same kind of preset choices as other Communicate apps, but shares no code with them beyond the practice field components.

## AI and external calls

- **Model calls, all on the server**:
  - Scenario: the scenario form values and a new random scenario id are sent. The model returns the title, setting, NPC profile, stakes, and opening line. Temperature 0.9. Light tier.
  - Turn (NPC reply): the dialogue so far, the learning focus, the NPC's hidden motive, and the person's character sheet are sent. The model returns the NPC's line and the updated scene. Temperature 0.7.
  - Coach: the scene context, the NPC's last line, the person's reply, and the learning focus are sent. The model returns the grade and analysis. Temperature 0.7. Uses the signed-in user's default model.
  - Hint: the scene context, the NPC's last line, and the learning focus are sent. One suggested reply comes back. Temperature 0.7. Light tier.
- **Per-minute limit**: every model call made through `getLlmForCurrentUser` counts against the signed-in user's per-minute AI limit. Going over it raises `AiRateLimitError`.
- **What the person sees on failure**: the action returns a readable message (for example the zod message for invalid input, or the error raised by the model wrapper). The board shows the coach, NPC and hint errors next to the reply box (`coachError`, `npcError`, `hintError`), and the draft is kept.
- **What user data is sent**: everything the person types in the setup form (up to 150 characters per custom value), the scene, and the replies. The setup footer tells the person this.
- **eu-compliance-review applies**: personal text goes to a model, and coach grades are kept on the account when the toggle is on.

## Open questions

- The model tier for the coach and the NPC turn is not spelled out in `executive-eq/actions/index.ts`. The code says the default, which the wrapper in `lib/generate.ts` describes as the "complex" tier. Checked by reading only.
