# Platform pages (part A)

Grouped documentation for the first half of the signed-in pages that are not apps. "Not an app" means the page is in neither the By skill board nor the Dashboard app cards, so it is not listed as a learning or tool app. These pages are the admin area, the Agent Builder, chat, language profiles and the settings pages.

The split comes from section 5 of `docs/APP_LISTER.md` ("Pages that are not apps (54)"). That section lists 54 entries in order. The first 27 are covered here, and the last 27 belong to `platform-pages-b`, which is not documented in this folder.

## Summary

- **Pages covered here:** 27 (the first 27 entries of section 5).
- **Pages left for platform-pages-b:** 27 (entries 28 to 54). Count confirmed by listing the 54 entries first.
- **Redirect pages inside this half:** none are a plain redirect. One page, `/chat/agents`, redirects only when the address names a replaced agent (see below). Several pages redirect when the user is not allowed in.
- **Access:** every page here checks the signed-in user on the server. Admin pages also check the admin role.

## Pages covered in this folder

Admin (admins only), 4 pages:

- `/admin/billing`: Billing & Subscription
- `/admin/pages`: Page Manager
- `/admin/settings`: System Settings
- `/admin/users`: User Management

Agent Builder, 18 pages:

- `/agent-builder/a2a`: Remote agents
- `/agent-builder/admin-approvals`: Admin Approvals (admins see requests; others see none)
- `/agent-builder/by-skill`: Agents by skill
- `/agent-builder/dashboard`: Agent noticeboard
- `/agent-builder/memory`: Agent Memory
- `/agent-builder/prebuilt`: Prebuilt agents
- `/agent-builder/profile`: My profile
- `/agent-builder/prompts`: Prompt Studio
- `/agent-builder/prompts/[itemId]`: one prompt (edit, versions, restore)
- `/agent-builder/setup`: My agents (the Agent Builder home)
- `/agent-builder/setup/[agentId]`: edit and test one saved agent (admins only)
- `/agent-builder/setup/build`: build an agent from cards (admins for shared agents)
- `/agent-builder/setup/new`: build a new agent (admins only)
- `/agent-builder/skills`: Skill Studio
- `/agent-builder/skills/[itemId]`: one skill (edit, versions, restore)
- `/agent-builder/subject`: Skill notes
- `/agent-builder/traces`: Agent Traces (admins see the list; others see a message)
- `/agent-builder/traces/[traceId]`: one trace (admins only)

Chat, 1 page:

- `/chat/agents`: Chat

Language, 1 page:

- `/linguistic/language-profiles`: Profiles (language pair and level)

Settings, 3 pages:

- `/settings/account`: Account and security
- `/settings/ai`: AI and speech
- `/settings/quest`: Quest mode

## Pages left for platform-pages-b (27)

These are documented in `platform-pages-b`, not here:

- Skills and start: `/skills`, `/start`
- Examples and fallbacks: `/[...catchAll]`, `/example`, `/example/settings`
- Hubs and progress: `/dashboard`, `/general`, `/general/rss/manager`, `/growth`, `/gym`, `/gym/progress`, `/gym/work`, `/gym/x/[id]`, `/learn`, `/learn/sessions`, `/learn/skill-architect/[id]`, `/learn/skill-architect/new`, `/learn/tools`, `/linguistic`, `/path`, `/personal`, `/practice`, `/tools`, `/tools/brain-dump`, `/tools/brain-dump/[id]`, `/tools/brain-dump/new`, `/utilities`

## Redirect pages

Inside this half, no page is a plain redirect. These are the redirects that apply here:

- **`/chat/agents`, replaced agent addresses:** when `?agent=` names an agent that was merged into another, and that agent is not in the user's list, the page sends the user to the replacement. The map is in the code (not a redirect file):
  - `builtin-explain` and `builtin-feynman` go to `/chat/agents?agent=builtin-explainer`.
  - `builtin-writing-assistant` goes to `/chat/agents?agent=builtin-writer`.
  - `builtin-story-time` goes to `/chat/agents?agent=builtin-language-tutor`.
- **Access redirects (not old addresses):**
  - A signed-in user without the admin role is sent to `/dashboard?denied=admin` from the admin pages and the admin-only Agent Builder pages.
  - A user who must change a password is sent to `/settings/account?required=password` from every page in this half (the check is in the parent layout).
  - A user with no session is sent to `/login`.

Redirect pages outside this half, found while reading the code (they are in section 9 of `APP_LISTER.md`, and are documented with their own half):

- `/admin` goes to `/admin/users`.
- `/agent-builder` goes to `/chat/agents` when the user is not an admin and has at least one agent, and otherwise to `/agent-builder/setup`.
- `/agent-builder/chat` goes to `/chat/agents`, keeping the query string.
- `/settings` goes to `/settings/account`.

## Index

- `architecture.md`: the parts, the server and browser split, and the request paths.
- `flow.md`: the page order and one spec per page.
- `design.md`: layout, patterns, colour roles, and the exceptions to the UI rules.
- `data.md`: every stored record these pages read or write.
- `requirements.md`: numbered requirements and non-functional needs.

Related: the project UI rules are in `webui/AGENTS.md`, and the [web UI architecture](../../../webui/architecture.md) is in `docs/webui/`.

## Open questions

- **OQ-1, text inside child components not read.** The pages hand their content to child components. The on-screen text inside these was not read in this pass, so it is not documented: `AnnouncementEditor`, `AiSettingsForm`, `UserManagement`, `AdminContainer` (Page Manager), `AgentEditor`, `DeckBuilder`, `AgentsManager`, `AgentsBySkill`, `StudioManager`, `StudioEditor`, `A2AAgentsManager`, `AdminApprovalsPanel`, `AgentDashboard`, `AgentMemoryManager`, `PrebuiltAgents`, `ProfileEditor`, `SubjectEditor`, `TraceList`, `TraceDetailView`, `ChatWorkspace`, `LanguageProfilesManager`, `Appearance`, `AccountSecurity`, `ProfilesManager`, `SpeechSettings`, `QuestSettingsForm`, and `FormMessage`. The actions these offer are therefore listed from the server actions the pages import, not from their buttons.
- **OQ-2, Admin Approvals panel.** What non-admins see in `AdminApprovalsPanel` when the list is empty is not read.
- **OQ-3, Remote agents.** How `A2AAgentsManager` fetches an agent card from an address, and what it shows on failure, is not traced.
- **OQ-4, Deck builder model calls.** The page file says the builder builds agents "with AI". The model call inside `DeckBuilder` was not read, so what data it sends is not stated here.
- **OQ-5, import on page load (resolved for reading).** `/agent-builder/setup` and `/chat/agents` start `importPersonas`, and `/chat/agents` also starts `importTutorSessions`. Both were read: each runs once per user and retries after a failure. Their inner steps (the exact rules for each imported record) were not traced.
- **OQ-6, Page Manager store.** The seed marker file (`pages-seeded.json`) is set in `features/masteradmin/admin/actions/page-actions.ts`. The store that holds the page list was not read.
- **OQ-7, Chat storage (resolved for reading).** Chat threads are kept in the Mastra agent memory database. `features/agent-builder/lib/mastra-runtime.ts` opens it at the path set by `AGENT_MEMORY_DB_PATH`, and uses the file name `mastra.db` when that is not set.
- **OQ-8, Browser checks not run.** Layout at phone and desktop widths, colour contrast and the two-tap and confirm behaviour were not checked in a browser. Everything here comes from reading code.
- **OQ-9, Announcement removal control.** Saving blank text turns the announcement off. `saveAnnouncement` stores a record with blank text and logs "Removed the announcement", and `readAnnouncement` returns no announcement for blank text, so System Settings shows "Off". Whether `AnnouncementEditor` gives a button for this is not read.
- **OQ-10, Who can change the prompt and skill libraries.** The page files of the Prompt Studio and Skill Studio list pages do not check the admin role. Only the "Use in a new agent" button is admin-only. Whether the create, save, restore and delete actions check the role was not read (`features/agent-builder/actions/prompt-actions` and `skill-actions`). The libraries are shared by the whole app (`prompts.json`, `skills.json`).
- **OQ-11, Dates in the studio pages.** The prompt and skill detail pages format dates with the server's default formatting. The time zone shown can differ from the person's. Not checked in a browser.
