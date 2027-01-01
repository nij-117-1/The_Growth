# Language Roleplay: architecture

This file lists the parts of the app, where each part runs, how a request moves through them, and what it connects to. The screens are described in [flow.md](flow.md). The stored records are described in [data.md](data.md).

## The parts

All paths are relative to `webui/src/`.

### Routes (server pages)

- `app/(authenticated)/linguistic/roleplay/page.tsx`: the Roleplay Chat route. Sets the page title "Roleplay Chat" and wraps `RoleplayPage` in `ToolSessions` with `toolId="linguistic.roleplay"`, `label="roleplay"` and `picker`. It is a server component.
- `app/(authenticated)/linguistic/roleplay/roles/page.tsx`: the persona manager route. Renders `RoleplayRolesPage`.
- `app/(authenticated)/linguistic/language-tester/roleplay/page.tsx`: a redirect only, to `/linguistic/roleplay`.

### Client components (browser)

- `features/linguistic/roleplay/components/pages/RoleplayPage.tsx`: the whole chat screen. Holds the settings, the chat history, the draft, the scene state, and the send, redo, restart, undo and copy handlers. Chooses the phone or desktop layout.
- `features/linguistic/roleplay/components/pages/RoleplayRolesPage.tsx`: the persona manager. Holds the list, the form, the AI-draft step, and the two-tap delete.
- `features/linguistic/roleplay/components/chat/SceneForm.tsx`: the scene settings panel (scene picker, "Surprise me", AI scene, character, level, extra instructions).
- `features/linguistic/roleplay/components/chat/SceneCard.tsx`: the card that shows the current scene, the goal, progress, and example scenes before the first line.
- `features/linguistic/roleplay/components/chat/RoleplayTranscript.tsx`: the message list. Shows each learner line, each character reply, the help toggle and the coach notes.
- `features/linguistic/roleplay/components/chat/RoleplayPhoneView.tsx`: the phone layout (header, goal strip, chat, bottom sheet). Holds no state; all state is in `RoleplayPage`.
- `features/linguistic/components/ChatSurface.tsx`: the shared chat frame (empty state, transcript area, error banner, composer).
- `features/linguistic/components/ChatHeaderActions.tsx`: the shared "Restart scene" button with its two-tap confirm and the save status.
- `features/linguistic/components/ChatParts.tsx`: the shared message log, speech bubbles and the typing indicator.
- `features/linguistic/components/CoachFeedback.tsx`: the shared coach block under a reply.

### Server actions (server, called from the browser)

- `features/linguistic/roleplay/actions/chat.ts`: `roleplayChatAction`. One chat turn.
- `features/linguistic/roleplay/actions/scenario.ts`: `roleplayScenarioAction`. Writes a scene from a hint.
- `features/linguistic/roleplay/actions/roles.ts`: `listRoleplayRolesAction`, `createRoleplayRoleAction`, `updateRoleplayRoleAction`, `deleteRoleplayRoleAction`, `generateRoleplayRoleAction`. Persona list, create, edit, delete and AI draft.

Every action returns `{ ok, data }` or `{ ok: false, error }`, so expected failures reach the screen as text. This comes from `toResult` in `lib/action-result.ts`.

### Server-only libraries

- `lib/chat.ts` (`roleplayReply`): builds one structured model call for a chat turn. Imports `"server-only"`.
- `lib/scenario-generate.ts` (`generateRoleplayScenario`): builds the model call that writes a scene.
- `lib/role-generate.ts` (`generateRoleplayRole`): builds the model call that drafts a persona.
- `lib/roles-store.ts` (`listRoles`, `createRole`, `updateRole`, `deleteRole`): the per-user persona file. Imports `"server-only"`.
- `lib/action-result.ts` (`toResult`): turns a thrown error into a returned error. Imports `"server-only"`.
- `lib/signatures.ts`: the output contract for a chat turn (`roleplayTurnSchema`, with the order rule that puts reasoning fields before numbers) and for scene writing.

### Pure libraries (run on either side)

- `lib/scene.ts`: limits (`PERSONA_MAX` 5000, `MESSAGE_MAX` 2000, `ROLE_NAME_MAX` 200, `HINT_MAX` 300, `INSTRUCTIONS_MAX` 1000, `HISTORY_LIMIT` 40), the goal reader `goalFrom`, the persona name helpers `roleKey` and `roleLabel`, `freeName`, and the Markdown export `chatToMarkdown`.
- `lib/scenarios.ts`: the twelve built-in scenes (`RANDOM_SCENARIOS`), `pickRandomScenario` (avoids the scene already loaded) and `placeScene` (builds a scene from a daily-life place).
- `lib/progress.ts`: `conversationProgress` and `progressLine`, which turn the chat into a progress line. Nothing is stored.
- `lib/input.ts`: `parseOrThrow` (zod validation with a fixed message), `transcriptText` (the history as plain text), and `priorTurns` (drops the latest learner line from the history sent to the model, since it is sent separately).
- `lib/mistake.ts`: `mistakeFrom`. Decides whether a correction is worth remembering.
- `types/index.ts`: the zod schemas and TypeScript types for messages, feedback, requests, responses and personas.
- `lib/*.test.ts`: tests for the pure helpers (`scene`, `scenarios`, `progress`, `input`, `mistake`, `signatures`, `roles-store`). They use `node:test`.

## Server and browser split, and why it matters

- **Browser**: holds the draft, the chat history, the settings and the scene state while the page is open. These values are written through `usePersistedState` into the active session, which is stored on the server (see "Connections to other apps").
- **Server**: owns the model calls, the persona file, and the learner's mistake and word records. Nothing the browser sends decides the owner or the language:
  - The owner comes from the signed-in identity on the server (`getCurrentIdentity()`).
  - The target and native languages come from the learner's saved pair on the server. The browser's `language` is overwritten (`roleplayChatAction` passes `language: pair.targetLanguage`).
- **Why it matters**: the model key and the persona file never reach the browser. A failed model call returns a fixed or schema message, not the provider's raw error. Each turn, the browser sends the persona text and the earlier turns to the server. The server does not keep a separate conversation; the saved session data is the only copy of the chat.

## Request path

Sending a learner line:

```
RoleplayPage (browser) → roleplayChatAction (server action)
  → getChosenLanguagePairForCurrentUser (reads the saved language pair)
  → parseOrThrow (checks the message, persona and level)
  → priorTurns and HISTORY_LIMIT (keeps the last 40 earlier turns)
  → roleplayReply → getLlmForCurrentUser → runStructured (one forced tool call)
  → model returns the reply, readings, coach feedback
  → mistakeFrom → recordMistake (mistake memory and My Words), if a correction exists
  → returns { ok, data } → RoleplayPage adds the character line to the history
```

Creating a persona:

```
RoleplayRolesPage (browser) → createRoleplayRoleAction (server action)
  → getCurrentIdentity (owner) → parseOrThrow (RoleSaveSchema)
  → createRole → updateUserData (the persona file, locked write)
  → returns the saved persona → the form shows "Saved “<name>”."
```

AI scene:

```
SceneForm "Create scene with AI" → roleplayScenarioAction
  → language from the saved pair → generateRoleplayScenario
  → runStructured (light tier) → { title, system_prompt }
  → RoleplayPage loads the scene (setting the scene replaces the persona text)
```

## Connections to other apps

- **Language profiles** (`features/linguistic/language-profiles`): the saved target and native languages and the saved CEFR level. The chat reads them on the server; `useFollowLevel` copies the saved level into the level control on first visit and when it changes. Setup of the pair is done in the Linguistic hub (`/linguistic`).
- **Sessions** (`features/sessions`): `ToolSessions` with `toolId="linguistic.roleplay"` gives the session list and the per-session storage. The list is described as page 2 in [flow.md](flow.md).
- **Learner memory** (`features/linguistic/memory`): `recordMistake` adds each correction to the learner's mistakes (up to 200). Other linguistic tools read that memory; they are not traced here.
- **My Words** (`features/linguistic/words`): `recordMistake` adds the correct form to the saved words with the source `mistake`, so it comes back for review. Limit 2000 words. If the list is full, the add fails and the error is logged; the reply is still shown.
- **Shared places** (`features/linguistic/shared/places`): `findPlace` gives the scene for a `?place=<id>` link.
- **Language Quiz** (`features/linguistic/language-tester`): `CefrLevel` type and `cefrLevelOptions` for the level control; `isExactAnswer` to decide whether a correction differs from the learner's line. See [Language Quiz](../language-quiz/README.md).
- **Shared explainer controls** (`features/learning/explainer`): `usePersistedState`, `DraftStatus` (save status and the two-tap clear), `OptionalFields` ("More options") and the form fields.
- **Activity log**: the roleplay does not write to the activity log. The practice record function that does is not called by this app (confirmed by reading the imports).

## AI and external calls

The app makes model calls from four places. All run on the server and use `runStructured` (`features/ai/lib/structured.ts`), which asks the model for one forced tool call and checks the answer with zod.

- **Chat turn** (`roleplayReply`, tool `write_roleplay_turn`): default model tier (complex). Temperature 0.9. Sends the persona text, target language, native language, CEFR level, session seed, extra instructions (or "Be creative." if empty), the earlier turns (up to 40), and the learner's latest line. Returns the character's line, its reading and translation, a correction and note, up to three suggested phrasings, the critique, a fluency score 1 to 10, and a goal flag.
- **Scene writing** (`generateRoleplayScenario`, tool `write_roleplay_scenario`): light tier. Temperature 1.0. Sends the target language and the learner's hint (or "None. Invent a fresh everyday situation.").
- **Persona draft** (`generateRoleplayRole`, tool `write_roleplay_persona`): light tier. Temperature 1.0. Sends the learner's idea (or "None. Invent an original character.") and the names of the learner's existing personas.
- **Failure texts seen by the learner**:
  - No model set up: the error from `getLlmForCurrentUser` is shown as is, "Add a model profile in Settings > AI, or ask an admin to configure a shared key."
  - Request error: "The AI request failed. Check your model in Settings > AI, then try again."
  - The model did not call the tool: "The model did not call the required tool."
  - Bad output: the validation message names the field (for example `fluency_score: …`), joined with other problems.
- **What the learner sees on failure**: in chat, the message stays in the box and the error reads "… Your message was not sent. It is back in the box." For the persona draft, the form keeps what the learner typed.

The eu-compliance-review applies. Personal data is sent to the model: the persona text, the learner's lines and history, the native and target languages, and the learner's hint or idea. Stored results: the chat in the session, mistakes and words in the learner's files, and personas in the persona file. Labels: the character's lines are labelled "Character (AI-generated)"; the coach block and the draft notice ("AI draft ready. Review it, then save.") are the other AI outputs. See [design.md](design.md) for the label exception.
