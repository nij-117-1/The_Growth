# Data: platform pages (part A)

This file lists every stored record these 27 pages read or write. Each store has its storage, its owner key, the fields (with type, meaning, whether required, allowed values, and who sets the value), one example, and its lifecycle.

Terms used:

- **App data folder:** the folder the app keeps its data in. The code calls it `DATA_DIR`. The real location is set by the operator and is not written here.
- **User data folder:** a sub-folder of the app data folder, one per user, named by username. The code calls the store that reads it `user-data`.
- **Owner key:** the value that decides whose record it is. For per-user data it is the username. The code takes it from the signed-in session (`validateIdentity`), never from the browser.
- **Optional (?):** the field may be missing from the stored record.
- **Example:** made-up values, for illustration only. They are not real records.

The app keeps some data in JSON files and one set in a MongoDB database. Each store below says which.

---

## Users

- **Name:** account records (`UserRecord`).
- **Storage:** JSON file `users.json` in the app data folder, or the path set by `USERS_JSON_PATH`. If `USER_DB_TYPE` is `mongo`, the same records are kept in MongoDB instead (database from `MONGODB_URI` and `MONGODB_DB_NAME`). Only names are written here.
- **Owner key:** `username` (unique; set when the account is made).
- **Written:** when an admin changes an account (create, reset password, roles, active, unlock, sign out). The field comments also describe failed sign-in attempts being counted and reset; the sign-in code that writes these was not read.
- **Read by:** `/admin/billing` (counts), `/admin/users` (list), `/settings/account` (the password-change flag).

Fields (`UserRecord`):

- `username`: text. Required. The sign-in name. Set when the account is made.
- `email`: text. Required. The account's email address. Set by the admin or at registration.
- `passwordHash`: text. Required. A one-way hash of the password. Never sent to the browser.
- `roles`: list of text. Required. Role names, such as "admin" or "user". Set by an admin.
- `active`: true or false. Required. Whether the account may sign in. Set by an admin.
- `createdAt`: text, a date and time. Required. When the account was made.
- `failedLoginAttempts` (?): number. Consecutive failed password attempts. Reset on success or when an admin re-activates the account. Set by the app.
- `sessionVersion` (?): number. Raised to sign out every session of the account (the field comment).
- `lastLoginAt` (?): text, a date and time. Last successful sign-in. Set by the app.
- `mustChangePassword` (?): true or false. Set after an admin picks the password. Cleared when the user changes it. Set by the app and the admin.
- `pendingApproval` (?): true or false. Set for accounts that registered and were not yet approved. Set by the app at registration.
- `revokedSessions` (?): list of text. Session ids that were signed out. Old entries are dropped after 100 (from the field comment).

What the admin list shows (`PublicUser`, derived, not stored):

- `username`, `email`, `roles`, `createdAt`, `lastLoginAt` (or none).
- `status`: "active" when `active` is true. "pending" when not active and `pendingApproval` is set. Otherwise "inactive".
- `locked`: true when the sign-in limiter is holding the account. It is computed when the list loads, not stored.

Example (made-up):

- `username`: "example-user"; `email`: "user@example.test"; `passwordHash`: (hidden); `roles`: ["user"]; `active`: true; `createdAt`: "2026-03-01T09:00:00.000Z"; `mustChangePassword`: absent.

Lifecycle:

- Created: by an admin (`createUserByAdmin`), or at registration (then `pendingApproval` is set until an admin approves it).
- Changed: by admin actions, and by sign-in attempts.
- Deleted: no delete action was seen in the functions this pass read (`listUsers`, `getAuditLog`, `updateUserRoles`, `setUserActive`, `unlockUser`, `signOutUser`, `resetUserPassword`). Whether a delete exists was not checked.
- Exported: not seen in these pages.
- Old records: not cleaned up by these pages.

---

## Admin audit log

- **Name:** admin and security activity (`AuditEntry`).
- **Storage:** `admin-audit.jsonl` in the app data folder. One JSON object per line, appended.
- **Owner key:** none. The log is for the whole app.
- **Written:** by the admin actions that record an entry (the code calls `recordAudit`). The role change, the announcement save and the shared-key save were read to do so. Which other admin actions record an entry was not checked for each one. Writing never throws: a failed log write is logged to the server log and does not undo the change.
- **Read by:** `/admin/users`, the 30 newest entries (`getAuditLog`, which calls `readAudit(30)`).

Fields:

- `at`: text, a date and time in UTC. Required. Set by the app when the entry is written.
- `actor`: text. Required. The username of the admin who did it.
- `action`: text. Required. What was done, in plain words. Examples from the code: "Changed roles", "Saved the shared AI key", "Published an announcement", "Removed the announcement".
- `target` (?): text. What it was done to (for example, a username or a model name).
- `detail` (?): text. Extra words, for example the roles that were set.

Example (made-up):

- `at`: "2026-03-02T14:20:00.000Z"; `actor`: "admin-user"; `action`: "Changed roles"; `target`: "example-user"; `detail`: "user".

Lifecycle:

- Created: when an admin action runs.
- Changed: never. The file is only appended to. Lines that cannot be read are skipped when the log is shown.
- Deleted or trimmed: no code in this half does this.
- Exported: not seen in these pages.

---

## Announcement

- **Name:** the dashboard announcement (`Announcement`).
- **Storage:** `announcement.json` in the app data folder. One record for the whole app.
- **Owner key:** none. One announcement for everyone.
- **Written:** by an admin, from `/admin/settings` (`saveAnnouncement`).
- **Read by:** `/admin/settings`, and the dashboard overview (`OverviewDashboard`). The dashboard is not in this half.

Fields:

- `markdown`: text. Required. The announcement text, trimmed. Blank text means no announcement. There is a length limit (the error text says "Keep it under {n} characters.").
- `updatedAt`: text, a date and time. Required. Set by the app at save time.
- `updatedBy`: text. Required. The admin's username, set by the app.

Example (made-up):

- `markdown`: "Maintenance on Sunday morning." `updatedAt`: "2026-03-03T08:00:00.000Z" `updatedBy`: "admin-user".

Lifecycle:

- Created or changed: each save replaces the whole record.
- Removed: a blank save. The stored record stays with blank text, and the reader treats blank text as no announcement (so the System Settings page shows "Off").
- Old records: replaced, not kept.

---

## Shared and personal AI settings

- **Name:** model profiles, default models, the admin's shared key, and speech settings.
- **Storage:** `ai-settings.json` in the app data folder (or the path set by `AI_SETTINGS_JSON_PATH`). One file with a `shared` entry and a `users` map.
- **Owner key:** for the shared entry, none (one entry for the app). For each user, the username (the key in the `users` map).
- **Written:** by an admin for the shared entry (`saveSharedAiSettings`, `clearSharedAiSettings`). By the user for their own profiles and speech (`saveAiProfile`, `deleteAiProfile`, `setDefaultAiProfile`, speech save).
- **Read by:** `/admin/billing`, `/admin/settings` (shared), `/settings/ai` (profiles and speech), and the settings layout (the "Set up" mark).

Shared entry (`StoredAiConfig`):

- `modelName`: text. Required. The model name, such as the provider's model id.
- `baseUrl`: text. Required. The endpoint address. May be empty for the default endpoint.
- `apiKeyEncrypted`: text. Required. The API key, encrypted. Never sent to the browser.
- `updatedAt`: text, a date and time. Required.

What the admin sees for the shared key (`AiSettingsView`, derived): `modelName`, `baseUrl`, `hasApiKey` (true or false), `updatedAt` (or none). The key itself is not shown.

Per user (`UserAiState`):

- `profiles`: list of profiles (below). Required; may be empty.
- `defaults`: for each tier, the id of the default profile, or none. Tiers are "light" and "complex".
- `pageSelections`: for each page path, the profile chosen for each tier on that page. Optional per tier.
- `speech` (?): text-to-speech (`tts`) and transcription (`transcription`) settings, each optional.

A profile (`StoredProfile`):

- `id`: text. Required. Made when the profile is created.
- `name`: text. Required. The name the user gives it.
- `modelName`: text. Required.
- `baseUrl`: text. Required. Empty means the default endpoint.
- `apiKeyEncrypted`: text. Required. Encrypted.
- `createdAt`, `updatedAt`: text, dates and times.
- `tier` (?): "light" or "complex". Profiles saved before tiers existed have none, and count as complex.

A profile as shown on the page (`AiProfileView`, derived): `id`, `name`, `modelName`, `customEndpoint` (true when a custom address is saved; the address itself is not sent), `hasApiKey`, `tier`, `isDefault`, `updatedAt`.

Speech settings (`StoredSpeechConfig`):

- `baseUrl`: text. Endpoint address. Blank falls back to the default chat profile.
- `model`: text. Model name for speech.
- `voice`: text. Voice name for text-to-speech. Not used for transcription.
- `apiKeyEncrypted`: text. Encrypted. Blank falls back to the default chat profile.
- `updatedAt`: text, a date and time.

Example (made-up, as stored):

- `shared`: `modelName` "example-model", `baseUrl` "", `apiKeyEncrypted` (encrypted text, not shown), `updatedAt` "2026-03-04T10:00:00.000Z".
- `users["example-user"]`: `profiles` with one profile (`id` "p-1", `name` "Everyday", `modelName` "example-light", `tier` "light"), `defaults` with `light` "p-1" and `complex` null.

Lifecycle:

- Created: when a profile or the shared key is saved for the first time.
- Changed: each save replaces that profile or entry. The API key is kept when the form leaves it blank.
- Deleted: a profile can be deleted (`deleteAiProfile`). The shared key can be cleared (`clearSharedAiSettings`). Exported: not seen in these pages.
- Old records: a legacy single-profile record is converted when read (the code in the store normalises it).

---

## Agents (saved, shared and personal copies)

- **Name:** saved agents (`AgentConfig`).
- **Storage:** `agents.json` in the app data folder (or the path set by `AGENTS_JSON_PATH`). Writes go through a file lock.
- **Owner key:** `id` of the agent. Saved agents are shared by admins; the copies a user keeps for themselves use the `owner` value set at run time (it is not stored).
- **Written:** by an admin, when an agent is saved, changed or deleted (`createAgent`, `updateAgent`, `deleteAgent`).
- **Read by:** `/agent-builder/setup` (the list), `/agent-builder/setup/[agentId]` (one agent), `/agent-builder/setup/build` (when a shared agent is named), `/chat/agents` (the chat options), and `/agent-builder/traces` (the name list for the filter). `/agent-builder/setup/new` reads the prompt and skill libraries, not this file.

Fields (`AgentConfig`):

- `id`: text. Required. Made when the agent is created.
- `owner` (?): text. Set only on prebuilt copies at run time. Never stored.
- `personal` (?): `temperature` (number), `topP` (number), `maxTokens` (number). Sampling settings for a user's own agent.
- `untraced` (?): true or false. Keeps the agent's runs out of the traces that admins can read.
- `name`: text. Required.
- `description`: text. Required.
- `instructions`: text. Required. The agent's prompt.
- `baseUrl`: text. Required. Model endpoint.
- `model`: text. Required. Model name.
- `apiKey`: text. Required. Secret. Stored encrypted as "enc:v1:" followed by the ciphertext (the code comment). Never sent to the browser.
- `mcpServers`: list. Connected tool servers. Each has a token (secret). The browser sees only "has a token" (`PublicMcpServer`).
- `subAgentIds`: list of text. Other saved agents this one can hand work to.
- `memoryEnabled`: true or false. Allows memory files per user. Off by default.
- `profileEnabled` (?): true or false. Allows reading and updating the user's profile. Off by default.
- `dashboardEnabled` (?): true or false. Allows reading and updating the noticeboard. Off by default.
- `skills`: list. Each skill has the fields of `SkillConfig` (not read in this pass).
- `canvasEnabled` (?): true or false. New chats start with the canvas on.
- `cardsEnabled` (?): true or false. Custom cards shown beside the chat.
- `cards` (?): list of `CardDefinition` (not read).
- `chatRoomEligible` (?): true or false. Can be picked for a chat room.
- `persona` (?): true or false. Talk-only: no tools, memory, skills or sub-agents.
- `starters`: list of text. Required. Example prompts on an empty chat. Up to four, written by the owner.
- `startForm` (?): list of `FormField` (not read). Questions asked before a new chat.
- `profileId` (?): text. The model profile the agent was saved from. Its fields were copied, so this is only a reference.
- `profileUpdatedAt` (?): text, a date and time. The profile's time when the agent was saved. A later profile edit makes the copy stale.
- `createdAt`, `updatedAt`: text, dates and times. Required.

Example (made-up, secrets hidden):

- `id`: "agent-7f2", `name`: "Weekly planner", `description`: "Helps plan the week.", `model`: "example-model", `apiKey`: (encrypted, not shown), `starters`: ["Plan my week"], `memoryEnabled`: true, `profileEnabled`: false, `createdAt`: "2026-03-05T12:00:00.000Z".

Lifecycle:

- Created, changed and deleted: by an admin, through the editor.
- Old records: older plain-text secrets still load (the code comment says so). Whether they are rewritten in encrypted form on the next save was not checked.
- Exported: not seen in these pages.

---

## Prompt library and skill library

- **Name:** Prompt Studio items and Skill Studio items (`StudioItem`).
- **Storage:** `prompts.json` and `skills.json` in the app data folder (`createStudio`). These are shared by the app, not kept per user.
- **Owner key:** none. The library belongs to the app. Whether creating and editing them is limited to admins was not read (OQ-10).
- **Written:** when an item is created, saved, restored or deleted.
- **Read by:** `/agent-builder/prompts`, `/agent-builder/prompts/[itemId]`, `/agent-builder/skills`, `/agent-builder/skills/[itemId]`, and `/agent-builder/setup/new` (to fill an agent's starting text).

Item fields (`StudioItem`):

- `id`: text. Required. Made when the item is created.
- `createdAt`, `updatedAt`: text, dates and times. Required.
- `versions`: list. Required. Every version ever saved. Versions are added, never changed.

Version fields (`StudioVersion`):

- `version`: number. Required. Starts at 1 and goes up by one on each save or restore.
- `note`: text. Required. Shown in the history. "Created" for the first version, "Restored from v{n}" for a restore, and the note the user wrote for a save (limited in length).
- `createdAt`: text, a date and time. Required.
- `body`: map of text to text. Required. Holds the fields the form shows. The code sets a length limit of 100,000 characters for these values (`MAX_TEXT_LENGTH`); where it is checked was not traced.

Prompt body fields (from `PROMPT_FIELDS`):

- `name`: text. Shown as "Name". Example placeholder "Support reply tone".
- `description`: text. Shown as "What it is for". Example placeholder "Replies to customer tickets".
- `content`: text. Shown as "Prompt". Multi-line. Example placeholder "You are a friendly support agent...".

Skill body fields (from `SKILL_FIELDS`):

- `name`: text. Shown as "Name". Hint "Lowercase letters, digits, and hyphens." Example placeholder "code-review".
- `description`: text. Shown as "When to use it". Example placeholder "Use when reviewing code changes".
- `instructions`: text. Shown as "Instructions". Multi-line. Example placeholder "When reviewing code: check correctness, style, and edge cases...".

Example (made-up, prompt):

- `id`: "prm-1", `createdAt`: "2026-03-06T09:00:00.000Z", `updatedAt`: "2026-03-07T09:00:00.000Z", `versions`: [version 1 with `note` "Created" and `body` with `name` "Support reply tone", and version 2 with `note` "Restored from v1"].

Lifecycle:

- Created: "Created" as the first version.
- Changed: each save adds a version. Restoring an older version adds a new version that copies it.
- Deleted: a delete action exists (`deletePromptAction`, `deleteSkillAction`). What it removes (the whole history or not) was not read.
- Exported: the editor is given an export label ("prompt" or "skill"). How the export works was not read.

---

## Trace records (MongoDB)

- **Name:** agent traces (`TraceRow`, `TraceDetail`).
- **Storage:** MongoDB collection named `traces`. Connection from `MONGODB_URI`. Database name from `AGENT_TRACE_DB_NAME` (the code has a default). Names only are recorded here.
- **Owner key:** none on the record. Access is limited to admins by the pages.
- **Written:** by the trace server, not by these pages.
- **Read by:** `/agent-builder/traces` (list, 25 per page, filters) and `/agent-builder/traces/[traceId]` (one trace).

Summary fields (`TraceRow`):

- `trace_id`: text. One id per run, 32 lowercase hex characters (the code checks this format).
- `name`: text. Name of the run.
- `service_name`: text. Which service recorded it (used by the service filter).
- `start_time`: text, a date and time.
- `duration_ms`: number. Length of the run in milliseconds.
- `span_count`: number. Number of steps.
- `error_count`: number. Number of steps that failed.
- `agent_name`: text or none. The agent's name when known.
- `model_calls`: number. Calls to a model.
- `input_tokens`, `output_tokens`: numbers. Tokens used.

Totals (`TraceListResult.totals`): the number of traces, model calls, input tokens, output tokens, errors, and the average duration in milliseconds. The list also gives the list of services.

Detail fields (`TraceDetail`): `trace_id`, `name`, `service_name`, `start_time`, `end_time` (text, date and time), `duration_ms`, `span_count`, `error_count`, and `spans` (the steps; the shape of each step was not read).

Example (made-up): `trace_id` "0a1b2c3d4e5f60718293a4b5c6d7e8f9", `name` "agent run", `service_name` "builder", `duration_ms` 1840, `span_count` 6, `error_count` 0, `agent_name` "Weekly planner", `model_calls` 2, `input_tokens` 950, `output_tokens` 210.

Lifecycle: created by the trace server. These pages do not change or delete traces.

---

## Remote agents

- **Name:** remote (A2A) agents (`A2AAgentConfig`).
- **Storage:** `a2a-agents.json` in the app data folder (or the path set by `A2A_AGENTS_JSON_PATH`). One list for the app.
- **Owner key:** none (the list is not per user; the read function takes no user).
- **Written:** by the remote agents manager (create, update, delete). Which of these the manager offers was not read (OQ-3).
- **Read by:** `/agent-builder/a2a`, and `/chat/agents` (as options, with model "A2A").

Fields:

- `id`: text. Required.
- `sourceUrl`: text. Required. The address the user typed. The agent card is fetched from it.
- `endpointUrl`: text. Required. The address of the agent's message endpoint, taken from the card.
- `name`: text. Required.
- `description`: text. Required.
- `version`: text. Required. The version from the card.
- `skills`: list. Each has `id`, `name` and `description` (text).
- `createdAt`, `updatedAt`: text, dates and times.

Example (made-up): `id` "rem-1", `sourceUrl` "https://agent.example.test/card", `endpointUrl` "https://agent.example.test/rpc", `name` "Trip helper", `version` "1.0", `skills` [one skill].

Lifecycle: created, changed and deleted by the manager. Exported: not seen.

---

## Per-user data (user data folder)

All of these are kept in the user's folder, one store name per record. Each store is read and written through the user-data store, with the owner key set to the signed-in username.

**Personal agents (`agent-builder.personal`)**

- Fields (`PersonalState`):
  - `agents`: list of personal agents. Required.
  - `defaultAgentId`: text. The agent that a new chat opens with. Empty means the built-in Assistant.
  - `imported`: true or false. Set when the older personas have been brought over.
- Each personal agent (`PersonalAgent`):
  - `id`: text, starts with "my-". Required.
  - `name`: text, at most 60 characters.
  - `description`: text, at most 200 characters.
  - `avatar`: text. Required.
  - `systemPrompt`: text. Required. The agent's instructions.
  - `model`: text. Optional model override. Empty uses the chat model from settings.
  - `temperature`, `topP`: numbers. Sampling settings.
  - `maxTokens`: number. 0 leaves the limit to the provider.
  - `starters`: list of text.
  - `startForm` (?): list of form fields.
  - `autoSpeak`: true or false. Reads each finished reply aloud.
  - `canvas` (?): true or false.
  - `chatRoomEligible` (?), `persona` (?): true or false.
  - `createdAt`, `updatedAt`: text, dates and times.
- Limits: at most 100 personal agents (`MAX_PERSONAL_AGENTS`).

**Prebuilt switches (`agent-builder.prebuilt`)**

- `enabled`: list of ids. Switched on by the user (for example, skill coaches).
- `off`: list of ids. Switched off by the user, from the ready-made agents that start on.

**Prebuilt settings (`agent-builder.prebuilt-settings`)**

- A map from prebuilt agent id to settings (`PrebuiltSettings`):
  - `profileId`: text. Empty follows the Chat page's model.
  - `instructions`: text. Empty keeps the app's own prompt.
  - `updatedAt`: text, a date and time.

**Agent switches per skill (`agent-builder.skills-off` and `agent-builder.skills-only`)**

- Each is a map from agent id to a list of learning skill ids.
- `skills-off`: the agent is switched off in those skills.
- `skills-only`: the agent is used only in those skills.
- Only lists of text are kept; anything else is ignored.

**Language profiles (`language-profiles`)**

- Fields (`LanguageProfilesState`):
  - `profiles`: list of profiles. Required.
  - `activeProfileId`: text. Required. The pair in use.
  - `chosen`: true or false. True once the user has picked a pair. The built-in default does not count.
- Each profile (`LanguageProfile`):
  - `id`, `name`, `nativeLanguage`, `targetLanguage`: text. Required.
  - `level` (?): a CEFR level in the target language (the list of levels was not read).
  - `goal` (?): text. Why the user is learning, in their words.

**Learning skills (`master-subjects`)**

- The list of the user's learning skills and which one is active. The full shape was not read.

**Quest settings (`activity-view`)**

- Fields (`QuestSettings`):
  - `system`: true or false. Default off. Older records that used a `view` value of "quest" count as on.
  - `ui`: true or false. Default off.
- The game look applies only when both are on. Read with these defaults when nothing is saved yet.

**Agent memory folder (`agent-memory`, inside the user data folder)**

- `profile.md`: the user's profile text. Help text in code: "The user's profile: short facts under headings."
- `notes.md`: the noticeboard notes, in Markdown. Help text in code: "The user's noticeboard notes, in Markdown."
- `dashboard.md`: the noticeboard items (format below).
- `MEMORY.md`: an index name in code (its use was not read).
- `skills/{skillId}/subject.md`: the notes for one learning skill. Help text in code: "Notes about one skill that the owner's agents share: current focus, difficulties, decisions and next step."
- Per-agent memory files and the per-agent ability choices: stored in this folder, but not read in this pass.

Noticeboard item format (`dashboard.md`):

- Headings: "## Open", "## Done", "## Dismissed". The heading sets the item's status: `open`, `done` or `dismissed`.
- Each item is one line: `- [id] title | from | date | note | outcome`. Fields are separated by " | ". A new item is written as `- [new] …`, and the code gives it an id.
- Field meanings: `id` (text, kept when it exists), `title` (text), `from` (who raised it), `date` (text), `note` (text), `outcome` (text).
- Limits: up to 30 open items and up to 50 closed items (constants in the code; enforcement was not traced).

Example (made-up, noticeboard item): `## Open` then `- [d3f9a1] Book the dentist | Planner | 2026-03-10 | Due this week | `.

Chat threads (Mastra memory):

- Conversations are kept in the agent memory database (`mastra.db` by default, or the path in `AGENT_MEMORY_DB_PATH`), not in a JSON file.
- Thread fields (`ChatThread`): `id` (text), `title` (text, from the first message), `createdAt`, `updatedAt` (text, dates and times), `parentThreadId` (?, text; the conversation this one branched from), `rootThreadId` (text; the first conversation in the branch family), `forkOrdinal` (?, number; which user message the branch changes, counting from 0).
- Owner key: the username, and the agent (the memory resource id combines the agent id and the username).
- Read by: `/agent-builder/setup` (time of last chat), `/chat/agents`.

Lifecycle for per-user data:

- Created: on first save of each record, or by the one-time imports.
- Changed: each save replaces the record, or adds to it.
- Deleted: for chats, there is a delete function for threads. Per-user files are not removed by these pages.
- Exported: not seen in these pages.

---

## Links to other apps' data

- The dashboard overview reads the announcement (written here).
- The Linguistic tools use the language profiles (written here, read elsewhere).
- Every AI feature reads the profiles and shared key (written here).
- The Quest flags change the look of every page (written here).
