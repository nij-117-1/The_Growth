# Architecture: platform pages (part A)

These 27 pages share one shell and a few shared layers. Each page is a short server file that checks the user, loads data, and passes it to a feature component. The shell is described first, then the parts, then the request paths.

For the whole web UI, see the [web UI architecture](../../../webui/architecture.md), written by another agent in `docs/webui/`.

## The parts

**Group shell (applies to every page in this half)**

- `webui/src/app/(authenticated)/layout.tsx`: the signed-in frame. It checks the account (`requireAccountReady`), reads the voice status, the Quest setting and the active skill, then renders the navbar, skip link and page content. The folder name `(authenticated)` is a route group: it is part of the source path but not of the URL.
- `webui/src/app/(authenticated)/loading.tsx`: the wait screen for every page in the group.
- `webui/src/app/(authenticated)/error.tsx`: the error screen for every page in the group.
- `webui/src/app/(authenticated)/not-found.tsx`: the "not found" screen, used when a page calls `notFound()`.

**Area layouts (add a side menu or a guard)**

- `admin/layout.tsx`: runs `requireAdminPage()` and wraps the admin pages in the shared side-menu shell for the Admin area.
- `agent-builder/layout.tsx`: reads the identity, works out whether the user is an admin, and mounts the Agent Builder side menu (`AgentBuilderLayoutClient`). The menu's items are in `features/navigation/lib/nav-index.ts`. The Admin group (Approvals, Traces) appears only for admins.
- `settings/layout.tsx`: mounts the settings tabs (Account, AI and speech, Quest mode) and works out the two marks on them: the AI "Set up" mark and the Quest state.
- `chat/agents/page.tsx` has no layout file, but its page removes the frame's padding so the chat fills the window.

**Pages (27 in this half)**

- Admin: `admin/billing`, `admin/pages`, `admin/settings`, `admin/users`.
- Agent Builder: `agent-builder/a2a`, `admin-approvals`, `by-skill`, `dashboard`, `memory`, `prebuilt`, `profile`, `prompts`, `prompts/[itemId]`, `setup`, `setup/[agentId]`, `setup/build`, `setup/new`, `skills`, `skills/[itemId]`, `subject`, `traces`, `traces/[traceId]`.
- Chat: `chat/agents`.
- Language: `linguistic/language-profiles`.
- Settings: `settings/account`, `settings/ai`, `settings/quest`.

Pages that are redirects (`admin/page.tsx`, `agent-builder/page.tsx`, `agent-builder/chat/page.tsx`, `settings/page.tsx`) are outside this half. `chat/agents/page.tsx` redirects only for replaced agent addresses.

**Child components (feature folders)**

Each page passes its data to a feature component, for example `UserManagement` (`features/auth/components/user-management`), `AgentEditor` (`features/agent-builder/components/editor/agent-editor`), `StudioManager` (`features/agent-builder/components/studio/studio-manager`), `ChatWorkspace` (`features/agent-builder/components/chat/chat-workspace`) and `LanguageProfilesManager`. Their own text and buttons were not read in this pass (see the README open questions).

**Server actions (called from the components, not from the page files)**

- Admin: `listUsers`, `getAuditLog`, `createUserByAdmin`, `resetUserPassword`, `updateUserRoles`, `setUserActive`, `unlockUser`, `signOutUser` (`features/auth/actions/admin.ts`). `listUsers` and `getAuditLog` call the admin check directly. The six change actions run through a helper, `run` (lines 28 to 31 of that file), which checks the admin role first and returns "Admin access is required." to a caller without it. The guard rules inside each action are listed in `requirements.md` (PPA-FR-12).
- Admin settings: `getSharedAiSettings`, `saveSharedAiSettings`, `clearSharedAiSettings` (`features/ai/actions/settings.ts`), and `saveAnnouncement` (`features/announcement/actions.ts`).
- Studios: `createPromptAction`, `savePromptVersionAction`, `restorePromptVersionAction`, `deletePromptAction` (`features/agent-builder/actions/prompt-actions`), and the matching `...Skill...` actions (`actions/skill-actions`).
- Memory: `listMemoryAgents`, `loadProfile`, `loadSharedFile`, `loadDashboard`, `loadAgentMemory`, `setAgentAbility`, `saveMemoryFile` (`features/agent-builder/actions/memory-actions.ts`).
- Admin approvals: `listAdminApprovals` (`features/agent-builder/actions/admin-approval-actions`).
- AI profiles: `listAiProfiles`, `saveAiProfile`, `deleteAiProfile`, `setDefaultAiProfile`, `getSpeechSettings` (`features/ai/actions/profiles.ts` and `speech.ts`).

**Shared libraries (read by the pages)**

- Access: `validateIdentity`, `requireAdminPage`, `requireAccountReady` (`features/identity/lib/auth-guard.ts`); `hasAdminRole` (`features/auth/lib/policy.ts`). Role check: a role named "admin", in any letter case.
- Stores: see `data.md` for each store and the file or database it uses.
- Visual helpers: `PageHeader` and `SetPageTitle` (page heading and browser title), `PHONE_PAGE` (spacing for phones, `features/agent-builder/components/phone-page.ts`), `StatusList` and the status helpers (`features/admin-console/status.ts`), `setup-status.ts` (the AI setup lines).
- Chat routing: `chatPath` and `CHAT_HREF` (`features/chat/lib/chat-modes.ts`; the chat address is `/chat/agents`), and `REPLACED_AGENTS` (`features/agent-builder/lib/replaced-agents.ts`).

## Server and browser split

- Every page file in this half is a server component. None has a `"use client"` line. Each reads its data on the server before the page renders. All of them except `linguistic/language-profiles/page.tsx` set `export const dynamic = "force-dynamic"`, so their data is read on each request. The language profiles page does not set it (checked by reading the file and grepping the group).
- The browser gets only what the page passes down as props. Secrets are not passed: the AI profile view says "The address itself never reaches the browser" and the agent view strips the API key.
- Some pages compute a value on the server and pass it down, so the server and browser show the same result. For example, the admin pages pass the dates already formatted in UTC (`formatStamp`).
- Because the pages are server components, checks such as `requireAdminPage()` run before any data is read. A browser cannot skip them by calling the page directly.

## Request paths (text flow)

Admin user list (`/admin/users`):

```text
Browser → (authenticated) layout → admin/layout → page
  → requireAdminPage → validateIdentity → hasAdminRole (not admin: redirect to /dashboard?denied=admin)
  → listUsers and getAuditLog (in parallel, each failure gives null)
  → UserManagement (users, currentUser, initialFilter) or "The user database could not be read…"
  → audit list (30 newest) or "The activity log could not be read…"
```

Agent Builder home (`/agent-builder/setup`):

```text
Browser → (authenticated) layout → agent-builder layout (admin flag) → page
  → validateIdentity → importPersonas (once per user; see "Imports that run on page load")
  → personalState, listAgents, loadModelChoices
  → per agent: listOwnedThreads (last chat time) and profile freshness
  → AgentsManager (agents, activity, personal agents, defaultAgentId)
```

Chat (`/chat/agents`):

```text
Browser → (authenticated) layout → chat page (full window)
  → listAgents, listA2AAgents, validateIdentity (in parallel)
  → importTutorSessions, importPersonas (once per user; see "Imports" below)
  → prebuilt, personal and saved options, filtered to the active skill
  → ?agent= is a replaced id and not in the list? → redirect to its replacement
  → ChatWorkspace (agents, defaultAgentId, canEditAgents)
```

Shared AI settings save (from `/admin/settings`):

```text
AiSettingsForm → saveSharedAiSettings (server action)
  → requireAdmin → encrypt the key → write ai-settings.json (shared entry)
  → revalidate /admin/settings → page re-reads the shared settings
```

## Imports that run on page load

Two pages start a one-time import of older data for the signed-in user. Both run at most once at a time per user, never throw (a failure is logged and tried again on the next load), and leave the original old data unchanged:

- **Older personas (`importPersonas`, in `features/agent-builder/lib/personal-import.ts`).** Runs on `/agent-builder/setup` and `/chat/agents`. It adds older personal agents to the user's list, sets the default agent only if none is set, and records `imported` once it finishes. Deleted agents and chats stay deleted, as the code comment says.
- **Older Tutor Chat sessions (`importTutorSessions`, in `features/agent-builder/lib/tutor-import.ts`).** Runs on `/chat/agents`. Turns old Tutor Chat sessions into Tutor agent conversations, once. The comment says the old files are only read, never changed or removed.

## Connections to other apps

- **Chat and Agent Builder share the same agents.** Saved agents, personal agents and prebuilt agents are written by the Agent Builder pages and read by Chat.
- **Skills scope everything.** The "active skill" (a learning field such as "Spanish A2", called a master subject in code) decides which agents Chat lists (`agentsInSkill`), which notes `subject.md` is shown, and which agents the by-skill page marks on. It is read from `features/master-subject/lib/context.ts`.
- **AI profiles are used everywhere.** The profiles on `/settings/ai` and the shared key on `/admin/settings` are read by every AI feature, not only these pages.
- **The dashboard reads the announcement.** `features/dashboard/components/OverviewDashboard.tsx` reads `announcement.json`, which System Settings writes.
- **Quest mode changes the whole frame.** The frame in `(authenticated)/layout.tsx` reads the Quest setting and sets a `data-quest-ui` attribute when it is on. The Quest page writes that setting.
- **Language profiles feed the linguistic tools.** The Linguistic hub asks for a pair before it shows its tools (from the `chosen` flag in the store).
- **Traces come from a separate trace server.** The trace pages only read the traces the trace server wrote to MongoDB.

## AI and external calls

- **Model calls from Chat.** Chat runs agents that call a model. The call path and what it sends were not read in this pass (OQ-1). The Skill Studio page says that "An agent loads a skill's instructions only when a task calls for it, so the text is sent to the model only then."
- **Deck builder (`/agent-builder/setup/build`).** The page file describes it as building an agent "from cards with AI". Whether its model call sends personal data was not read (OQ-4).
- **Model profiles (`/settings/ai`).** The page says: "Text you send to an AI feature goes to the endpoint of the profile that feature uses. API keys are stored encrypted on the server and are never shown again." Keys are encrypted with `encryptSecret` before they are written (`features/ai/lib/store.ts`).
- **Shared key (`/admin/settings`, `/admin/billing`).** One admin-set key serves users who have no key. Its billing is done by the provider. The billing page says "The provider behind this key bills the usage."
- **Remote agents (`/agent-builder/a2a`).** The page connects to agents at an address the user enters and fetches their agent card. The fetch and what is sent were not read (OQ-3).
- **Traces (`/agent-builder/traces`).** Traces record each agent run, model call and tool call. They are read from MongoDB through `MONGODB_URI` and `AGENT_TRACE_DB_NAME`. The page is for admins only.

**eu-compliance-review applies.** These pages handle personal data (username, email and roles on the account page; the profile file; agent memory; chat threads), send user text to model calls (chat, agents, the deck builder and speech settings), and keep traces of model calls. A consent, retention and AI-transparency review is needed before release. The audit log records admin actions with the admin's username and has no deletion rule in the code this pass read.

## Failure behaviour

- **Not signed in:** `validateIdentity` sends the user to `/login`, keeping the requested address.
- **Not an admin:** `requireAdminPage` sends the user to `/dashboard?denied=admin`.
- **Must change password:** `requireAccountReady` sends the user to `/settings/account?required=password`.
- **Data cannot be read:** the admin user page shows "The user database could not be read. Check the server log, then reload."; the billing page shows "Could not load" in the affected line; the AI settings page shows "Could not check your model setup. Try again in a moment." and the error text from the action.
- **Unknown item:** `notFound()` shows the app's "Page not found" screen (for prompts, skills, saved agents, build from a saved agent, and traces).
- **Unexpected error:** the group's `error.tsx` shows "Something went wrong" with "Try again" and "Go to Dashboard".
