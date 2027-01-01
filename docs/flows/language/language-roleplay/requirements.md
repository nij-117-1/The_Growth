# Language Roleplay: requirements

Status meanings: **Built** (the code does it and the reading confirms it), **Partial** (some of it is done, or it depends on something not checked), **Not built**, **Unknown** (the code does not say, or it was not checked by running).

All checks below were made by reading the code. None was run in a browser (see Open questions in [README.md](README.md)).

## Functional requirements

- **language-roleplay-FR-01: hold an in-character conversation.** Built.
  - Acceptance: with a persona in "Character" and a saved language pair, sending a line adds it to the chat and returns a reply in the target language from the character.
  - Source: `webui/src/features/linguistic/roleplay/components/pages/RoleplayPage.tsx` (`handleSend`); `actions/chat.ts`; `lib/chat.ts`.

- **language-roleplay-FR-02: choose a scene.** Built.
  - Acceptance: choosing "Ordering at a busy café" under "Everyday scenes" sets the "Character" text and the scene title. "Surprise me" loads a different built-in scene.
  - Source: `components/chat/SceneForm.tsx`; `lib/scenarios.ts` (`RANDOM_SCENARIOS`, `pickRandomScenario`); `RoleplayPage.tsx` (`applyScene`).

- **language-roleplay-FR-03: write a scene with the AI.** Built.
  - Acceptance: with a hint, "Create scene with AI" loads a scene with a title and a persona text. The model is instructed to end the persona with a line starting "Goal for the learner: "; the output is not checked for that line. An empty hint asks for a fresh everyday situation.
  - Source: `actions/scenario.ts`; `lib/scenario-generate.ts`; `lib/signatures.ts` (`ROLEPLAY_SCENARIO_INSTRUCTIONS`).

- **language-roleplay-FR-04: save, edit and delete personas.** Built.
  - Acceptance: "Save persona" with a name and character text adds the persona to "Saved personas" after a reload; "Save changes" changes only the character text; "Delete" removes the persona only after a second tap.
  - Source: `components/pages/RoleplayRolesPage.tsx`; `actions/roles.ts`; `lib/roles-store.ts`.

- **language-roleplay-FR-05: draft a persona with the AI.** Built.
  - Acceptance: "Draft with AI" fills the name and character text in the form; nothing appears in "Saved personas" until "Save persona" is pressed; "Bring back my text" restores the previous text.
  - Source: `RoleplayRolesPage.tsx` (`generate`); `actions/roles.ts` (`generateRoleplayRoleAction`); `lib/role-generate.ts`.

- **language-roleplay-FR-06: coach note for each reply.** Built.
  - Acceptance: each character reply shows a critique, a fluency score from 1 to 10, up to three suggested phrasings and a goal flag, in the schema's fields.
  - Source: `lib/signatures.ts` (`roleplayTurnSchema`, `ROLEPLAY_TURN_ORDER`); `lib/chat.ts`; `components/CoachFeedback.tsx`.

- **language-roleplay-FR-07: reasoning before scores.** Built.
  - Acceptance: the model's output order puts the critique, the correction, the reply and the suggestions before the fluency score and the goal flag. A wrong order is rejected and asked again.
  - Source: `lib/signatures.ts` (`ROLEPLAY_TURN_ORDER`); `webui/src/features/ai/lib/structured.ts` (`orderViolation` path).

- **language-roleplay-FR-08: goal and progress.** Built.
  - Acceptance: the scene card shows "Your goal: " and the goal text; once the coach marks it, "Goal reached: " appears; the progress line shows the number of lines and the average fluency.
  - Source: `components/chat/SceneCard.tsx`; `lib/scene.ts` (`goalFrom`); `lib/progress.ts`; `components/chat/RoleplayPhoneView.tsx`.

- **language-roleplay-FR-09: reply help on demand.** Built.
  - Acceptance: "Show help" shows the romanised reading (when there is one) and the translation; "Hide help" hides them.
  - Source: `components/chat/RoleplayTranscript.tsx` (`ReplyHelp`).

- **language-roleplay-FR-10: redo the last line and restart.** Built.
  - Acceptance: "Redo my last line" removes the last learner line and the reply after it, and puts the line back in the box. "Restart scene" clears the chat after a second tap within four seconds.
  - Source: `RoleplayPage.tsx` (`handleRetry`, `handleNew`); `components/ChatHeaderActions.tsx`.

- **language-roleplay-FR-11: undo a scene change.** Partial.
  - Acceptance: after a scene change that replaced a chat, "Undo" restores the chat and the scene while the page stays open.
  - Partial: the replaced chat is held in page memory only, so it is lost on reload.
  - Source: `RoleplayPage.tsx` (`replaced`, `handleUndo`).

- **language-roleplay-FR-12: corrections remembered.** Built.
  - Acceptance: when the coach offers a corrected line that differs from the learner's line, the correction is added to the learner's mistake memory and to My Words with the source `mistake`; a repeated correction raises its count.
  - Source: `lib/mistake.ts` (`mistakeFrom`); `actions/chat.ts`; `features/linguistic/memory/store.ts` (`recordMistake`); `features/linguistic/memory/memory.ts` (`addMistake`); `features/linguistic/words/lib/words.ts` (`addWords`).

- **language-roleplay-FR-13: copy the chat.** Built.
  - Acceptance: "Copy chat" copies the title and each line as Markdown, with the coach notes as quotes. The button then shows "Copied" for about two seconds; if copying fails, "Could not copy. Select the text and copy it by hand." appears.
  - Source: `lib/scene.ts` (`chatToMarkdown`); `RoleplayPage.tsx` (`handleCopy`).

- **language-roleplay-FR-14: deep links open a scene.** Partial.
  - Acceptance: `/linguistic/roleplay?persona=<key>` loads that persona, and `?place=<id>` loads the place scene (offered, not forced, when a chat has lines). The parameter is removed from the address after it is read.
  - Partial: the parameters are read only when the chat mounts, and the session picker shows the list first, so the scene loads after a session is opened. Not run in a browser.
  - Source: `RoleplayPage.tsx` (the two effects); `tool-sessions.tsx` (picker view).

- **language-roleplay-FR-15: language pair and level come from the saved profile.** Built.
  - Acceptance: the chat reply is in the saved target language even when the browser sends another value; the level control follows the saved level when it changes.
  - Source: `actions/chat.ts` (`pair.targetLanguage`); `actions/scenario.ts`; `language-profiles/hooks/useFollowLevel.ts`.

- **language-roleplay-FR-16: named sessions.** Built.
  - Acceptance: "New session" creates a session; sessions can be opened, renamed, duplicated and deleted; each keeps its own chat and settings; 100 sessions per tool is the limit.
  - Source: `webui/src/features/sessions/components/tool-sessions.tsx`; `components/session-list.tsx`; `lib/session-repo.ts`.

- **language-roleplay-FR-17: old route redirects.** Built.
  - Acceptance: a request to `/linguistic/language-tester/roleplay` ends at `/linguistic/roleplay`.
  - Source: `webui/src/app/(authenticated)/linguistic/language-tester/roleplay/page.tsx`.

- **language-roleplay-FR-18: input limits.** Built.
  - Acceptance: a learner line longer than 2000 characters is not sent and the box keeps the text; a persona longer than 5000 characters is refused when saved.
  - Source: `lib/scene.ts` (`MESSAGE_MAX`, `PERSONA_MAX`); `RoleplayPage.tsx` (`handleSend`); `types/index.ts` (`RoleSaveSchema`).

- **language-roleplay-FR-19: AI output is labelled.** Partial.
  - Acceptance: each character line carries "Character (AI-generated)"; a drafted persona is shown for review before it is saved.
  - Partial: the coach block does not carry an AI label.
  - Source: `components/chat/RoleplayTranscript.tsx`; `components/CoachFeedback.tsx`; `RoleplayRolesPage.tsx`.

- **language-roleplay-FR-20: phone layout.** Built.
  - Acceptance: below 768px the chat fills the screen, the composer is at the bottom and the scene settings open in a bottom sheet titled "Scene and level".
  - Source: `components/chat/RoleplayPhoneView.tsx`; `RoleplayPage.tsx` (`isPhone`).

## Non-functional requirements

- **language-roleplay-NFR-01: accessibility.** Partial.
  - Every control is reachable by keyboard with a focus ring; icon-only buttons have labels; errors use the alert role and progress uses the status role; the chat log is a polite live region.
  - Partial: the send-button spinner does not check reduced motion.
  - Source: `components/ChatSurface.tsx` (line with `animate-spin`); `components/ChatParts.tsx`; `RoleplayRolesPage.tsx`.

- **language-roleplay-NFR-02: language of the interface.** Built.
  - The interface text is English. The chat and the coach notes use the learner's saved target and native languages; persona text is free text written by the learner or the AI.
  - Source: the on-screen strings in the files named in the flow; `actions/chat.ts`.

- **language-roleplay-NFR-03: data kept on the server, owner from the signed-in user.** Built.
  - Persona and session records are stored under the signed-in user's name on the server; the browser does not choose the owner.
  - Source: `actions/roles.ts` (`currentUsername`); `webui/src/features/sessions/lib/session-repo.ts`.

- **language-roleplay-NFR-04: model calls stay on the server.** Built.
  - Model calls run in modules that import `"server-only"`; the model key is not sent to the browser.
  - Source: `lib/chat.ts`; `lib/role-generate.ts`; `lib/scenario-generate.ts`.

- **language-roleplay-NFR-05: size of each model call.** Built.
  - At most 40 earlier turns are sent with each line; the persona is at most 5000 characters; a session value is at most 2 MB and a session at most 8 MB.
  - Source: `lib/scene.ts` (`HISTORY_LIMIT`); `lib/session-repo.ts` (`MAX_VALUE_BYTES`, `MAX_SESSION_BYTES`).

- **language-roleplay-NFR-06: notice of what is sent to the model.** Partial.
  - Two hints say what is sent: the scene hint ("Sent to the AI model, which writes the scene. Empty gives a new one.") and the persona idea ("Your idea and the names of your personas are sent to the AI model."). The character text hint says it is sent with every line. No consent step was found.
  - Source: `components/chat/SceneForm.tsx`; `RoleplayRolesPage.tsx`.

- **language-roleplay-NFR-07: retention.** Unknown.
  - No retention period for chats, mistakes or words was found in the code. See Open questions in [README.md](README.md).
  - Source: none found; `data.md` (Lifecycle).
