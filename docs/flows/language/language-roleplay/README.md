# Language Roleplay

Slug: `language-roleplay` · Category: Language · Catalogue: "Language (14)" in `docs/APP_CATALOGUE.md`

## Summary

Language Roleplay lets a learner step into a scene and hold a conversation in their target language with a character. The learner either picks a built-in scene, has the AI write one, or uses a persona they saved. Each time the learner sends a line, the character replies in role and a coach note is shown under the reply. The note covers grammar and vocabulary, a fluency score from 1 to 10, better ways to say the line, and whether the scene's goal has been reached.

The app has two screens:

- **Roleplay Chat** (`/linguistic/roleplay`): the conversation, with the scene settings beside it on desktop or in a bottom sheet on phones.
- **My roleplay personas** (`/linguistic/roleplay/roles`): a manager for saved characters. It is a sub-page of the same app.

The catalogue describes the app as: "Step into a scene with any persona you describe and hold an in-character conversation."

Terms used in these docs:

- **Persona**: the text that tells the AI who the character is, how they speak, and what they want. Stored as the "system prompt" in the code. Saved personas are called "personas" on screen.
- **Scene**: a named persona loaded into the chat. Built-in scenes are called "Everyday scenes" on screen.
- **Goal**: the line "Goal for the learner: …" at the end of a persona. It tells the learner what to achieve in the conversation.
- **Session**: a named workspace that holds a chat, its settings and its draft. Sessions are listed by the shared session picker (see `architecture.md`).
- **CEFR level**: the language level scale (for example B1). The character's replies are written at the chosen level.

## Where it is reached

- **Navigation board**: "Language Roleplay" is in the Practise group of the Language category (`webui/src/features/navigation/lib/app-categories.ts`).
- **Linguistic tools registry**: the Roleplay tools list (`webui/src/features/linguistic/lib/roleplay-tools.ts`) gives two entries, "Roleplay Chat" (`/linguistic/roleplay`) and "Roleplay Roles" (`/linguistic/roleplay/roles`).
- **Page catalogue**: `webui/src/features/pages/data/pages.ts` lists it as "Roleplay" in the Education category.
- **Folded address**: the navigation registry maps `/linguistic/roleplay/roles` to `/linguistic/roleplay` as its parent (`FOLDED_APPS` in `app-categories.ts`).
- **Links from other screens**:
  - The Trip checklist has a link "Practise lost luggage and check-in talk" to `/linguistic/roleplay` (`webui/src/features/practical/trip/TripChecklist.tsx`).
  - The Today page has a link "Practise a longer conversation" to `/linguistic/roleplay?place=<id>` (`webui/src/features/linguistic/today/components/WrapUp.tsx`).
  - The Everyday page links to `/linguistic/roleplay?place=<id>` (`webui/src/features/linguistic/everyday/components/PlaceDetail.tsx`).
  - The persona manager's "Practise" buttons link to `/linguistic/roleplay?persona=<key>`.
  - The Starter packs list `/linguistic/roleplay` (`webui/src/features/skill-workspace/lib/starter-packs.ts`).
- **Routes**:
  - `/linguistic/roleplay`: `webui/src/app/(authenticated)/linguistic/roleplay/page.tsx`. Renders `RoleplayPage` inside `ToolSessions`. Page title "Roleplay Chat".
  - `/linguistic/roleplay/roles`: `webui/src/app/(authenticated)/linguistic/roleplay/roles/page.tsx`. Renders `RoleplayRolesPage`.
- **Redirect from an old address**: `/linguistic/language-tester/roleplay` redirects to `/linguistic/roleplay` (`webui/src/app/(authenticated)/linguistic/language-tester/roleplay/page.tsx`). That old address belongs to the Language Quiz app, so see [Language Quiz](../language-quiz/README.md). The comment in that file says "Roleplay Coach was merged into Roleplay Chat. Old links land on the merged tool."

## Sub-apps, tabs, and modes

- **Roleplay Chat** (`/linguistic/roleplay`): the conversation and scene settings. Shares the app's session data. Desktop and phone layouts are the same route; the layout switches at 768px (see `design.md`).
- **Session list** (inside Roleplay Chat): the shared picker shows "Your roleplay sessions" when the page opens, before a chat is shown. Shares the app's session data. Each session has its own chat, settings and draft.
- **My roleplay personas** (`/linguistic/roleplay/roles`): create, edit, delete and AI-draft saved personas. Does not use sessions. Its data is one file per user, shared by all sessions. Shares the visual design of Roleplay Chat.
- **Phone view** (below 768px): same data, a full-height chat with the scene settings in a bottom sheet titled "Scene and level".

## Access

- Both routes sit under the signed-in route group `(authenticated)`. The URLs do not include that folder name.
- Server actions identify the user with `getCurrentIdentity()` (`webui/src/features/ai/lib/llm.ts`). The persona actions in `actions/roles.ts` and the model lookup use it. The chat action reads the learner's saved language pair through `getChosenLanguagePairForCurrentUser()`.
- The brief asks that the owner come from `validateIdentity()`. This app uses `getCurrentIdentity()`. See Open questions.

## Exits and outcomes

- **Session list**: "All sessions" (phone icon with that label, or the navbar button on desktop) returns to the list of sessions.
- **Scene settings**: "Manage my personas" opens `/linguistic/roleplay/roles`.
- **Personas page**: "Back to Roleplay Chat" returns to `/linguistic/roleplay`. "Practise" opens `/linguistic/roleplay?persona=<key>`.
- **Language pair**: "Choose a pair" opens `/linguistic` when no language pair is saved.
- **Corrections**: each correction the coach makes is saved to the learner's mistake memory and added to "My Words" with the source "mistake" (see `data.md`). The app does not link to those screens itself.
- **Copy**: "Copy chat" copies the conversation to the clipboard as Markdown. Nothing is downloaded.

## Open questions

- Layout at phone and desktop widths was not run in a browser. Layout statements come from reading the code.
- Contrast and dark-mode appearance were not checked.
- The owner of persona records comes from `getCurrentIdentity()`. The project brief says the owner should come from `validateIdentity()`. Check which one the project standard requires.
- When a link such as `?persona=` or `?place=` opens the page, the session picker shows the session list first, and the chat (which reads those parameters) mounts only after a session is opened. This is read from `ToolSessions` (`webui/src/features/sessions/components/tool-sessions.tsx`), not run.
- The exact device fallback when the server cannot be reached (the notice "Can't reach the server, so this work is saved on this device only.") was not traced through `usePersistedState` and the session storage.
- Whether the per-minute AI call limit (`AI_CALLS_PER_MINUTE`, read in `webui/src/features/ai/lib/llm.ts`) applies to these calls was not traced.
- Retention: the code keeps chats until the session is deleted, keeps mistakes (up to 200) and words (up to 2000) until the learner removes them or the limit pushes out the oldest mistakes. No retention period was found in code. Status: Unknown.
- The roles list on the chat page ignores a failed load (`.catch(() => null)`), so the scene picker shows only built-in scenes without a message. Confirmed by reading only.

## Index

- [architecture.md](architecture.md): the parts, the server and browser split, the request path, connections and the AI calls.
- [flow.md](flow.md): the pages in order, with states and actions.
- [design.md](design.md): layout, patterns, colour roles, interaction rules and exceptions to the project UI rules.
- [data.md](data.md): every stored record, its fields and lifecycle.
- [requirements.md](requirements.md): numbered requirements with status, acceptance checks and sources.
- Architecture of the web app: [docs/webui/architecture.md](../../../webui/architecture.md).
