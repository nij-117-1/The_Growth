# Flow: platform pages (part A)

This file gives the page order, then one spec for each of the 27 pages. The numbers match section 5 of `docs/APP_LISTER.md`, so 1 to 27 can be checked against that list.

A few terms used below:

- **Route:** the address a page answers to, without the `(authenticated)` folder name.
- **Region:** a block of the page, in reading order.
- **Store:** the file or database a page reads. See `data.md`.
- **Master subject (skill):** a learning field that the user sets up, such as "Spanish A2". The page code calls it a master subject. The screens say "skill".
- **Skill (Skill Studio):** a different thing. It is a reusable instruction text that agents load only when a task needs it. The screens use the same word for both, so this file says "learning skill" when it means the first sense.
- **Agent:** an AI assistant with instructions, a model and optional abilities. Saved agents are made by the user or an admin. Prebuilt agents come ready-made. Personal agents belong to one user.
- **Coach:** a built-in agent tied to one learning skill. The page says "The coach belongs to this skill."
- **Tier:** the two levels of model profile. "Light" is for short, simple, high-volume actions. "Complex" is for long, reasoning-heavy or multi-step actions (the app's hint text).
- **Canvas:** a chat feature that the code calls "the canvas". An agent can start new chats with it on, and each chat can switch it. Its exact behaviour was not read.
- **CEFR level:** the common scale for language ability, from A1 (beginner) to C2 (proficient). The language profile stores the learner's level on this scale.
- **MCP server:** a tool server that an agent can call (MCP is the Model Context Protocol).
- **A2A (remote agent):** an agent that runs elsewhere and is reached by address. The page names the protocol and the code does not expand the name.
- **Mastra:** the agent framework the app uses for chat conversations and agent memory.
- **OTLP:** the standard format for sending trace records, named in the traces page's file comment.
- **Trace:** the record of one agent run, with its model calls and tool calls, as steps (spans).
- **WCAG:** the Web Content Accessibility Guidelines, the accessibility standard the app follows.

## Page order

1. `/admin/billing`: shows billing status. Next: a link to `/admin/settings`, or to pending accounts in `/admin/users`.
2. `/admin/pages`: edits the pages in navigation and search. No further route on this page.
3. `/admin/settings`: edits the announcement and the shared AI key. Next: back to this page after a save.
4. `/admin/users`: approves accounts, sets roles and shows recent admin activity.
   - Branch: a user who is not an admin goes to `/dashboard?denied=admin`.
5. `/agent-builder/a2a`: connects remote agents by address.
6. `/agent-builder/admin-approvals`: reviews tool calls that paused for an admin.
7. `/agent-builder/by-skill`: turns agents on or off per learning skill. Next: `/agent-builder/subject` to edit notes, or `/agent-builder/prebuilt`.
8. `/agent-builder/dashboard`: the shared noticeboard.
9. `/agent-builder/memory`: shows what each agent remembers and its abilities.
10. `/agent-builder/prebuilt`: switches the ready-made agents on or off.
11. `/agent-builder/profile`: the user's profile text.
12. `/agent-builder/prompts`: the Prompt Studio list. Next: `/agent-builder/prompts/[itemId]`.
13. `/agent-builder/prompts/[itemId]`: one prompt. Next: `/agent-builder/setup/new?prompt=…` (admins).
14. `/agent-builder/setup`: My agents (the Agent Builder home). Next: the editors (`/agent-builder/setup/new`, `/agent-builder/setup/[agentId]`) or `/agent-builder/setup/build`.
    - Branch: the page title and text differ for admins and other users.
15. `/agent-builder/setup/[agentId]`: edits and tests one saved agent (admins).
16. `/agent-builder/setup/build`: builds an agent from cards.
17. `/agent-builder/setup/new`: builds a new agent from a template, prompt or skill (admins).
18. `/agent-builder/skills`: the Skill Studio list. Next: `/agent-builder/skills/[itemId]`.
19. `/agent-builder/skills/[itemId]`: one skill. Next: `/agent-builder/setup/new?skill=…` (admins).
20. `/agent-builder/subject`: notes for each learning skill.
21. `/agent-builder/traces`: the trace list. Admins see traces. Others see a message and links to `/chat/agents` and `/agent-builder/memory`.
22. `/agent-builder/traces/[traceId]`: one trace (admins).
23. `/chat/agents`: the chat. Branch: an old replaced agent address goes to its replacement.
24. `/linguistic/language-profiles`: choose the language pair.
25. `/settings/account`: the account page. Branch: a user who must change a password stays here with a notice.
26. `/settings/ai`: model profiles, default models and speech.
27. `/settings/quest`: Quest mode on or off.

---

## 1. `/admin/billing`

**Identity**

- Route: `/admin/billing`
- Source: `webui/src/app/(authenticated)/admin/billing/page.tsx`
- Route group: `(authenticated)` is not in the URL.
- Component type: server component (no `"use client"` line). It is inside the admin layout, which checks for the admin role.

**Purpose:** Shows what this workspace can track or bill today, and says what this page will show once billing is connected.

**Layout regions**

1. Heading and description.
2. Card "Connected now", with a status list of three lines.
3. Card "When billing is connected", with three placeholder items.
4. Card footer with one link.

**On-screen text**

- Region 1:
  - Heading: "Billing & Subscription"
  - Description: "Plans, seats and invoices for this workspace."
- Region 2:
  - Card title: "Connected now"
  - Card description: "What this workspace can track or bill today."
  - Status list (label "Billing status"), three lines:
    - "Payments": value "Not connected". Detail: "No payment provider is set up, so nothing is charged and no invoices are sent yet."
    - "Seats in use": value "{n} active". Detail "{p} waiting for approval, {i} inactive." When there are waiting accounts, a link "Review 1 account waiting" or "Review {n} accounts waiting".
    - "Model usage": value is the model name, or "Shared key" if there is no name, or "No shared key" if no key is set. Detail: "The provider behind this key bills the usage." when a key is set, or "Each user brings their own key. Add one to cover users without a key." when not.
- Region 3:
  - Card title: "When billing is connected"
  - Card description: "This page will show three things."
  - Items: "Plan" with "The plan in use and when it renews."; "Seats" with "Accounts in use against the plan's limit."; "Invoices" with "Past invoices, ready to download."
- Region 4:
  - Button: "Open System Settings"
- Browser title: "Billing & Subscription | Admin"

**States**

- Empty: not applicable.
- Loading: the shared wait screen ("Loading..."), see `architecture.md`.
- Error, user list: the "Seats in use" line shows "Could not load" with "Try again in a moment."
- Error, shared AI settings: the "Model usage" line shows "Could not load" with the error text.
- Success: the three lines above.

**Actions**

- "Review {n} accounts waiting" (only when accounts are waiting): goes to `/admin/users?status=pending`. No change is made.
- "Open System Settings": goes to `/admin/settings`.
- This page changes nothing.

**Data on this page:** the user list (counts by status) and the shared AI key's status. See the Users and Shared AI settings sections in `data.md`.

---

## 2. `/admin/pages`

**Identity**

- Route: `/admin/pages`
- Source: `webui/src/app/(authenticated)/admin/pages/page.tsx`
- Component type: server component. It checks the admin role first.

**Purpose:** Lets an admin create, edit and remove the pages that appear in navigation and search.

**Layout regions**

1. Heading and description.
2. The Page Manager itself (`AdminContainer`, a child component; its text was not read, OQ-1).

**On-screen text**

- Heading: "Page Manager"
- Description: "Create, edit, and remove the pages listed in navigation and search."
- Browser title: "Page Manager | Admin"
- Search description (metadata): "Create, edit, and manage dashboard pages."

**States**

- Loading, error: the shared screens. The Page Manager's own states were not read.

**Actions**

- The page has no actions of its own. Create, edit and remove are in `AdminContainer` (not read, OQ-1).
- The seed marker file is set by the page actions in `features/masteradmin/admin/actions/page-actions.ts` (OQ-6).

**Data on this page:** the page list (store not read, OQ-6). The seed marker is `pages-seeded.json` under the app data folder.

---

## 3. `/admin/settings`

**Identity**

- Route: `/admin/settings`
- Source: `webui/src/app/(authenticated)/admin/settings/page.tsx`
- Component type: server component. Checks the admin role first.
- Design note: the file starts with an "Adopted design" comment. See `design.md`.

**Purpose:** Shows and edits what applies to everyone: the dashboard announcement and the shared AI model.

**Layout regions**

1. Heading and description.
2. "Live now" status list, with two lines that link to the forms below.
3. Left column: the announcement editor (`AnnouncementEditor`, anchor `#announcement-section`).
4. Right column: the shared AI settings form (`AiSettingsForm` with scope "shared", anchor `#shared-ai`), or an error line.

**On-screen text**

- Heading: "System Settings"
- Description: "What applies to everyone: the dashboard announcement and the shared AI model."
- Status list (label "Live now"):
  - "Dashboard announcement":
    - No announcement: value "Off", detail "Nothing is shown at the top of dashboards."
    - Announcement saved: value "Showing to everyone", detail "Published {d Mon yyyy} by {name}." (or "Published by {name}." if the date is missing). The date is in UTC.
    - Action: "Edit announcement".
  - "Shared AI model":
    - No key: value "Not set", detail "Users need their own key to use AI.", marked as needing attention.
    - Key saved: value is the model name, or "Key saved" if there is no name. Detail "Key saved, updated {d Mon yyyy}. Users without their own key use it." (or "Key saved. Users without their own key use it." with no date).
    - Action: "Edit shared AI key".
    - Read error: value "Could not load", detail is the error text.
- Browser title: "System Settings | Admin"
- Search description (metadata): "Workspace announcement and shared AI settings."

**States**

- No announcement: "Off" (an empty save also gives this, see OQ-9 in the README).
- No shared key: "Not set".
- Read error: "Could not load" in the status line, and the error text in the form area.
- Saved: "Showing to everyone" or the key line.

**Actions**

- "Edit announcement": moves to the announcement editor (an in-page link).
- "Edit shared AI key": moves to the shared AI form (an in-page link).
- Announcement editor: saves the text with `saveAnnouncement`. Saving blank text turns the announcement off. The buttons are in `AnnouncementEditor` (not read, OQ-1). The save also records an audit entry and refreshes the dashboard.
- Shared AI form: saves with `saveSharedAiSettings` and clears with `clearSharedAiSettings`. The form takes a model name, a base address and an API key. An empty key keeps the stored one (from the input type). The buttons are in `AiSettingsForm` (not read).

**Data on this page:** the announcement and the shared AI key. See `data.md`.

---

## 4. `/admin/users`

**Identity**

- Route: `/admin/users`
- Source: `webui/src/app/(authenticated)/admin/users/page.tsx`
- Component type: server component. Checks the admin role first.
- Query parameter: `status` (optional). Allowed values: `all`, `active`, `pending`, `inactive`. Any other value becomes `all`.

**Purpose:** Approve new accounts, set roles and control who can sign in.

**Layout regions**

1. Heading and description.
2. The user list with filters (`UserManagement`, child component; text not read, OQ-1). If the list cannot be read, an error message replaces it.
3. Disclosure "What can each role do?"
4. Disclosure "Recent security and admin activity".

**On-screen text**

- Heading: "User Management"
- Description: "Approve new accounts, set roles, and control who can sign in."
- If the user list cannot be read: "The user database could not be read. Check the server log, then reload."
- Disclosure "What can each role do?" contains:
  - "admin": "Everything a user can, plus the Admin area: users, pages, shared AI key and announcements."
  - "user": "All learning, practice, language and tool features, with their own data and settings."
  - "others": "Labels for your own use. They grant no extra access."
  - "This list covers password accounts. Roles of single sign-on users come from the identity provider."
- Disclosure "Recent security and admin activity" contains:
  - If the log cannot be read: "The activity log could not be read. Check the server log, then reload."
  - If empty: "Nothing recorded yet."
  - Each entry: "{actor}: {action}", then " · {target}" if there is one, then " ({detail})" if there is one, then the time as "YYYY-MM-DD HH:MM UTC".
- Browser title: "User Management | Admin"
- Search description (metadata): "Manage user accounts, roles, and permissions."

**States**

- Error, user list: the message above, in place of the list. The audit log still shows.
- Error, audit: the audit message above.
- Empty audit: "Nothing recorded yet."
- Success: the list and the log.

**Actions**

- Actions are in `UserManagement` (not read, OQ-1). The server actions it can call, all of which first check the admin role, are:
  - `createUserByAdmin` (create an account)
  - `resetUserPassword` (set a password)
  - `updateUserRoles` (set roles; writes an audit entry "Changed roles")
  - `setUserActive` (activate or deactivate)
  - `unlockUser` (clear a lock)
  - `signOutUser` (end the user's sessions)
- The page itself has no actions.

**Data on this page:** the user list and the 30 newest audit entries. See `data.md`.

---

## 5. `/agent-builder/a2a`

**Identity**

- Route: `/agent-builder/a2a`
- Source: `webui/src/app/(authenticated)/agent-builder/a2a/page.tsx`
- Component type: server component. Inside the Agent Builder layout.

**Purpose:** Connects agents that run elsewhere, using the A2A protocol (named on the page; the code does not expand the name). The user can then chat with them like any other agent.

**Layout regions**

1. Heading and description.
2. Remote agents list and add form (`A2AAgentsManager`; text not read, OQ-1).

**On-screen text**

- Heading: "Remote agents"
- Description: "Connect agents that run elsewhere over the A2A protocol, then chat with them like any other agent."
- Everything else: in `A2AAgentsManager` (not read).

**States**

- Not read (OQ-1, OQ-3).

**Actions**

- The manager receives a flag for whether the user may manage agents. Only admins get it.
- The store can create, update and delete remote agents, but which of these the manager offers was not read (OQ-3).

**Data on this page:** the remote agent list. See `data.md`.

---

## 6. `/agent-builder/admin-approvals`

**Identity**

- Route: `/agent-builder/admin-approvals`
- Source: `webui/src/app/(authenticated)/agent-builder/admin-approvals/page.tsx`
- Component type: server component. Reads the admin flag from the identity (not the admin guard), so non-admins see the page with no requests.

**Purpose:** Lists tool calls that an agent paused until an administrator decides. The agent resumes after the decision.

**Layout regions**

1. Heading and description.
2. Approvals panel (`AdminApprovalsPanel`, text not read, OQ-2).

**On-screen text**

- Heading: "Admin Approvals"
- Description: "Review tool calls that agents paused for an administrator. An agent resumes after you decide."

**States**

- Non-admin: no requests are loaded, and the panel receives that fact. What the panel shows was not read (OQ-2).
- Admin with no requests: the panel's text was not read (OQ-2).

**Actions**

- Approve or decline a paused call: offered by the panel (not read, OQ-2). The page has no actions of its own.

**Data on this page:** the paused tool calls (store read by `listAdminApprovals`, not traced).

---

## 7. `/agent-builder/by-skill`

**Identity**

- Route: `/agent-builder/by-skill`
- Source: `webui/src/app/(authenticated)/agent-builder/by-skill/page.tsx`
- Component type: server component. Query parameter: `skill` (a learning skill id). Without it, the active learning skill is used, then the first one.

**Purpose:** Shows which agents are on in each learning skill, and lets the user change that.

**Layout regions**

1. Heading and description.
2. If there are no learning skills: an empty state.
3. If there are: a row of skill buttons, a notes box for the selected skill, the agent list (`AgentsBySkill`, text not read), and a footnote.

**On-screen text**

- Heading: "Agents by skill"
- Description: "See and change which agents are on in each skill."
- Empty state:
  - Title: "No skills yet"
  - Text: "A skill is the field you are learning, such as Spanish. Each skill gets its own set of agents and notes. For example, Spanish A2 could have Language Tutor and Quiz Master on, and Quiz Master off in Piano."
  - Button: "Add your first skill" (goes to `/skills`)
- Skill buttons: a navigation block labelled "Skills", one button per skill. The selected one is marked as the current page.
- Notes box:
  - Heading: "subject.md"
  - Button: "Edit notes" (goes to `/agent-builder/subject?skill=…`)
  - With text: the notes, shown in a scrolling box.
  - Without text: "Empty. What you write here is shared by the agents working in {skill name}."
- Agent list locks (shown on rows):
  - The coach for this skill: "The coach belongs to this skill."
  - An agent that is always on: "Always on."
  - The coach row's source label is "Coach".
- Footnote: "Prebuilt agents you switched off entirely are not listed. Turn them on under Prebuilt agents." ("Prebuilt agents" is a link.)

**States**

- Empty: no learning skills, as above.
- Selected skill with no notes: "Empty. What you write here is shared by …"
- Selected skill with notes: the notes text.

**Actions**

- Skill buttons: change the selected skill.
- "Edit notes": opens `/agent-builder/subject` for this skill.
- Agent on/off and "selected" controls: in `AgentsBySkill` (not read, OQ-1). The "selected" flag is set from the agent's "only" rule for skills (stored per agent, see `data.md`). How the screen words that flag was not read.
- "Prebuilt agents": opens `/agent-builder/prebuilt`.

**Data on this page:** learning skills, per-skill switches, the user's agents and coach, prebuilt switches, and the skill's notes file. See `data.md`.

---

## 8. `/agent-builder/dashboard`

**Identity**

- Route: `/agent-builder/dashboard`
- Source: `webui/src/app/(authenticated)/agent-builder/dashboard/page.tsx`
- Component type: server component. Inside the Agent Builder layout.

**Purpose:** The noticeboard that the user and their agents share: topics worth following up.

**Layout regions**

1. Heading and description.
2. Noticeboard (`AgentDashboard`, text not read, OQ-1).

**On-screen text**

- Heading: "Agent noticeboard"
- Description: "Topics worth following up, from you and your agents. Check agent suggestions before you act on them."
- Items are grouped under the headings "Open", "Done" and "Dismissed" (from the file format, see `data.md`).

**States**

- Not read (OQ-1).

**Actions**

- The memory actions exist to add an item (`addDashboardItem`), change its status (`updateDashboardItem`) and turn an item into a task (`addDashboardItemAsTask`). Which of these the noticeboard offers was not read (OQ-1).

**Data on this page:** `dashboard.md` and `notes.md` (shared files), and the parsed items. See `data.md`.

---

## 9. `/agent-builder/memory`

**Identity**

- Route: `/agent-builder/memory`
- Source: `webui/src/app/(authenticated)/agent-builder/memory/page.tsx`
- Component type: server component. Query parameter: `agent` (optional agent id).

**Purpose:** Shows and edits what each agent remembers about the user, and which abilities each agent may use.

**Layout regions**

1. Heading and description.
2. Memory manager (`AgentMemoryManager`, text not read, OQ-1).

**On-screen text**

- Heading: "Agent Memory"
- Description, when a learning skill is active: "What each agent remembers about you in {skill}. Switch skill to see another. The profile and switches apply to all skills."
- Description, when none is active: "See and edit what each agent remembers about you, and choose what it may use."

**States**

- Not read (OQ-1).

**Actions**

- The memory actions exist for: choosing abilities per agent (`setAgentAbility`), saving a memory file (`saveMemoryFile`), deleting a topic file (`deleteTopicFile`), listing and undoing changes (`listMemoryChanges`, `undoMemoryChange`), and asking for an AI-suggested edit (`suggestAiEdit`). Which of these the manager offers was not read (OQ-1).
- The three abilities are "memory", "profile" and "dashboard" (the keys in code). Their labels on screen were not read.

**Data on this page:** the agents, the abilities, and the memory files for the active learning skill. See `data.md`.

---

## 10. `/agent-builder/prebuilt`

**Identity**

- Route: `/agent-builder/prebuilt`
- Source: `webui/src/app/(authenticated)/agent-builder/prebuilt/page.tsx`
- Component type: server component.

**Purpose:** Shows the ready-made assistants for common jobs. All start on. Each user can switch any of them off and change its model and prompt, for themselves only.

**Layout regions**

1. Heading and description.
2. The list of prebuilt agents (`PrebuiltAgents`, text not read, OQ-1).

**On-screen text**

- Heading: "Prebuilt agents"
- Description: "Ready-made assistants for common jobs. They are all on from the start. Switch off any you do not want in Chat."

**States**

- Not read (OQ-1).

**Actions**

- Switch an agent on or off for the user.
- Change its model (profile) and its prompt ("instructions"). An empty model follows the Chat page's model. An empty prompt keeps the app's own prompt. These come from the settings type (`PrebuiltSettings`). Which controls exist was not read (OQ-1).

**Data on this page:** the user's switches and per-agent settings. See `data.md`.

---

## 11. `/agent-builder/profile`

**Identity**

- Route: `/agent-builder/profile`
- Source: `webui/src/app/(authenticated)/agent-builder/profile/page.tsx`
- Component type: server component. Loads the profile file for the signed-in user.

**Purpose:** Lets the user write their profile once. The agents that have the profile ability on read it, so the user does not repeat it in every chat.

**Layout regions**

1. Heading and description.
2. The profile editor (`ProfileEditor`, with the current text as its starting value; text not read, OQ-1).

**On-screen text**

- Heading: "My profile"
- Description: "Tell your agents who you are once, instead of in every chat."

**States**

- Empty profile: the editor starts with an empty value (its text not read, OQ-1).

**Actions**

- Edit and save the profile (`saveMemoryFile`). The save sends the text the user started from, so a change an agent made in the meantime is not overwritten (as the action's comment says). Buttons not read (OQ-1).

**Data on this page:** the user's `profile.md`. See `data.md`.

---

## 12. `/agent-builder/prompts`

**Identity**

- Route: `/agent-builder/prompts`
- Source: `webui/src/app/(authenticated)/agent-builder/prompts/page.tsx`
- Component type: server component.

**Purpose:** The Prompt Studio list: reusable instructions for agents, each with a version history.

**Layout regions**

1. Heading and description.
2. The studio (`StudioManager`): the list, the create form and the examples. Parts not read (OQ-1).

**On-screen text**

- Heading: "Prompt Studio"
- Description: "Reusable instructions for your agents. An agent sends the text to the model as part of its instructions. Each save adds a version you can restore."
- Item label used by the studio: "Prompt".
- Form fields:
  - "Name" (placeholder "Support reply tone")
  - "What it is for" (placeholder "Replies to customer tickets")
  - "Prompt", a multi-line field (placeholder "You are a friendly support agent...")
- Examples: come from the studio configuration (not read, OQ-1).

**States**

- Empty list: in `StudioManager` (not read, OQ-1).

**Actions**

- Create a prompt: `createPromptAction`.
- Open a prompt: goes to `/agent-builder/prompts/{id}`.

**Data on this page:** the prompt library. See `data.md`.

---

## 13. `/agent-builder/prompts/[itemId]`

**Identity**

- Route: `/agent-builder/prompts/{itemId}`
- Source: `webui/src/app/(authenticated)/agent-builder/prompts/[itemId]/page.tsx`
- Component type: server component. Route parameter: `itemId`.

**Purpose:** Edit one prompt, see its versions, and restore an older one.

**Layout regions**

1. Heading (the prompt's name), description, and a row of buttons.
2. The editor (`StudioEditor`), with the same three fields as the list.

**On-screen text**

- Heading: the prompt's latest name.
- Description: "Version {n} of {count} · updated {date and time}".
- Buttons:
  - "All prompts" (goes to `/agent-builder/prompts`). On phones the button is hidden, and the breadcrumb is used.
  - "Use in a new agent" (admins only; goes to `/agent-builder/setup/new?prompt={id}`).
- Editor fields: "Name", "What it is for", "Prompt" (as on the list page).
- Not found: the app's "Page not found" screen.

**States**

- Not found: the app's "Page not found" screen.
- Saved: the next version is added to the history.

**Actions**

- Save a new version: `savePromptVersionAction`.
- Restore an older version: `restorePromptVersionAction`. The history records "Restored from v{n}".
- Delete the prompt: `deletePromptAction`. Whether it asks to confirm was not read (OQ-1).
- "Use in a new agent" (admins).

**Data on this page:** one prompt with its versions. See `data.md`.

---

## 14. `/agent-builder/setup`

**Identity**

- Route: `/agent-builder/setup`
- Source: `webui/src/app/(authenticated)/agent-builder/setup/page.tsx`
- Component type: server component. Query parameters: `edit` (an agent id to open in the editor) and `view` (optional).
- Side effect: on each load, it starts the one-time import of older personas (see `architecture.md`).

**Purpose:** The Agent Builder home. It lists the user's own and shared agents and leads to the editors.

**Layout regions**

1. Heading and description.
2. The agent list (`AgentsManager`, text not read, OQ-1). Each card shows the last chat time and whether the agent's model profile has changed since the agent was saved.
3. A footer line with a link to the prebuilt agents.

**On-screen text**

- Heading: "My agents" for admins, "Agents" for others.
- Description for admins: "An agent is an AI assistant you set up once for a job. Keep it to yourself or share it with everyone."
- Description for others: "AI assistants set up for particular jobs. Make your own, or chat with a shared one."
- Footer: "Ready-made agents for common jobs are on their own page:" then the link "Prebuilt agents", then ".".
- The card text comes from `AgentsManager` (not read, OQ-1).

**States**

- No agents: in `AgentsManager` (not read, OQ-1).

**Actions**

- Create and edit agents, and open chats: offered by `AgentsManager` (not read, OQ-1). The routes it can reach are `/agent-builder/setup/new` and `/agent-builder/setup/{id}`.
- Footer link: goes to `/agent-builder/prebuilt`.

**Data on this page:** the agents, the user's personal agents and their default, the last chat time for each agent, and each agent's profile freshness. See `data.md`.

---

## 15. `/agent-builder/setup/[agentId]`

**Identity**

- Route: `/agent-builder/setup/{agentId}`
- Source: `webui/src/app/(authenticated)/agent-builder/setup/[agentId]/page.tsx`
- Component type: server component. Route parameter: `agentId`.
- Guard: admins only (`requireAdminPage`). Others are sent to `/dashboard?denied=admin`.

**Purpose:** Edit and test one saved agent.

**Layout regions**

1. The editor (`AgentEditor`). Its layout and text were not read (OQ-1).

**On-screen text**

- This page adds no text of its own. The editor's text was not read (OQ-1).
- Not found: the app's "Page not found" screen.

**States**

- Unknown id: "Page not found".
- Profile changed since the agent was saved: a flag is passed to the editor, which shows it (its text not read).

**Actions**

- Edit, save and test the agent: in `AgentEditor` (not read, OQ-1).

**Data on this page:** one saved agent. The API key is not passed to the browser. MCP server tokens are reported only as "has a token". See `data.md`.

---

## 16. `/agent-builder/setup/build`

**Identity**

- Route: `/agent-builder/setup/build`
- Source: `webui/src/app/(authenticated)/agent-builder/setup/build/page.tsx`
- Component type: server component.
- Query parameters:
  - `mine`: a personal agent id to open (the user's own). Unknown ids show "Page not found".
  - `agent`: a shared agent id to open. Admins only (`requireAdminPage`). Unknown ids show "Page not found".
  - `idea`: a starting sentence for a new build. Ignored when a saved agent is opened.

**Purpose:** Builds an agent from cards. The page file describes this as building "with AI".

**Layout regions**

1. The deck builder (`DeckBuilder`, text not read, OQ-1).

**On-screen text**

- This page adds no text of its own. The builder's text was not read (OQ-1).

**States**

- Unknown `mine` or `agent` id: "Page not found".
- New build with an `idea`: the builder starts with that sentence.

**Actions**

- In `DeckBuilder` (not read, OQ-1). The model choices come from the editor data on the server.

**Data on this page:** the source agent (shared or personal), the model choices. See `data.md`. The model call inside the builder was not read (OQ-4).

---

## 17. `/agent-builder/setup/new`

**Identity**

- Route: `/agent-builder/setup/new`
- Source: `webui/src/app/(authenticated)/agent-builder/setup/new/page.tsx`
- Component type: server component. Query parameters: `template`, `prompt`, `skill`.
- Guard: admins only.

**Purpose:** Builds a new agent, starting from a template, a saved prompt, or a saved skill.

**Layout regions**

1. The agent editor (`AgentEditor`, given a starting value). Text not read (OQ-1).

**On-screen text**

- This page adds no text of its own.

**How the starting value is chosen**

- `template`: matches an instruction template by its label. Its text becomes the instructions.
- `prompt`: matches a saved prompt by id. Its content becomes the instructions, and its description is used as the agent's description. For the instructions, a prompt wins over a template if both are given.
- `skill`: matches a saved skill by id. Its name, description and instructions are added to the agent's skill list.
- With none of these, the editor starts empty.

**States**

- Matching nothing: the editor starts empty.

**Actions**

- In `AgentEditor` (not read, OQ-1).

**Data on this page:** the prompt and skill libraries (read to fill the starting value), and the editor data. See `data.md`.

---

## 18. `/agent-builder/skills`

**Identity**

- Route: `/agent-builder/skills`
- Source: `webui/src/app/(authenticated)/agent-builder/skills/page.tsx`
- Component type: server component.

**Purpose:** The Skill Studio list: reusable skills (instruction texts) that agents load only when a task needs them, each with a version history.

**Layout regions**

1. Heading and description.
2. The studio (`StudioManager`). Parts not read (OQ-1).

**On-screen text**

- Heading: "Skill Studio"
- Description: "Write skills and keep their history. An agent loads a skill's instructions only when a task calls for it, so the text is sent to the model only then."
- Item label used by the studio: "Skill".
- Form fields:
  - "Name", with the hint "Lowercase letters, digits, and hyphens." (placeholder "code-review")
  - "When to use it" (placeholder "Use when reviewing code changes")
  - "Instructions", a multi-line field (placeholder "When reviewing code: check correctness, style, and edge cases...")
- Examples: come from the studio configuration (not read, OQ-1).

**States**

- Empty list: in `StudioManager` (not read, OQ-1).

**Actions**

- Create a skill: `createSkillAction`.
- Open a skill: goes to `/agent-builder/skills/{id}`.

**Data on this page:** the skill library. See `data.md`.

---

## 19. `/agent-builder/skills/[itemId]`

**Identity**

- Route: `/agent-builder/skills/{itemId}`
- Source: `webui/src/app/(authenticated)/agent-builder/skills/[itemId]/page.tsx`
- Component type: server component.

**Purpose:** Edit one skill, see its versions, and restore an older one.

**Layout regions**

1. Heading (the skill's name), description, and a row of buttons.
2. The editor (`StudioEditor`), with the same three fields as the list.

**On-screen text**

- Heading: the skill's latest name.
- Description: "Version {n} of {count} · updated {date and time}".
- Buttons:
  - "All skills" (goes to `/agent-builder/skills`). Hidden on phones.
  - "Use in a new agent" (admins only; goes to `/agent-builder/setup/new?skill={id}`).
- Editor fields: "Name", "When to use it", "Instructions".
- Not found: the app's "Page not found" screen.

**States**

- Not found: "Page not found".

**Actions**

- Save a new version: `saveSkillVersionAction`.
- Restore an older version: `restoreSkillVersionAction`.
- Delete the skill: `deleteSkillAction`. Whether it asks to confirm was not read (OQ-1).
- "Use in a new agent" (admins).

**Data on this page:** one skill with its versions. See `data.md`.

---

## 20. `/agent-builder/subject`

**Identity**

- Route: `/agent-builder/subject`
- Source: `webui/src/app/(authenticated)/agent-builder/subject/page.tsx`
- Component type: server component. Query parameter: `skill` (a learning skill id; otherwise the active one, then the first).

**Purpose:** The notes file for each learning skill (`subject.md`). The agents working in that skill read it and can add to it.

**Layout regions**

1. Heading and description.
2. Either the empty state, or the skill buttons and the notes editor (`SubjectEditor`; its text not read, OQ-1).

**On-screen text**

- Heading: "Skill notes"
- Description: "One subject.md per skill, shared by the agents working in that skill."
- Empty state:
  - Title: "No skills yet"
  - Text: "Each skill has one notes file that its agents read and can add to. Add a skill, then write what they should know, for example "Current focus: chord changes"."
  - Button: "Add your first skill" (goes to `/skills`).
- Skill buttons: a navigation block labelled "Skills", one button per skill, the current one marked.

**States**

- No learning skills: the empty state.
- Skill with notes or without: the editor with the saved text.

**Actions**

- Switch skill: the skill buttons.
- Save notes: `SubjectEditor` (not read, OQ-1).

**Data on this page:** the notes file for the selected skill (`skills/{id}/subject.md` in the user's agent memory). See `data.md`.

---

## 21. `/agent-builder/traces`

**Identity**

- Route: `/agent-builder/traces`
- Source: `webui/src/app/(authenticated)/agent-builder/traces/page.tsx`
- Component type: server component. Query parameters: `q` (search text), `agent` (agent id), `service` (service name), `errors` (value `1` shows errors only), `page` (page number; 25 per page).
- Guard: the page checks the admin role itself. It does not redirect. Non-admins see a message.

**Purpose:** Lists agent runs recorded by the trace server, with filters.

**Layout regions (admins)**

1. Heading and description.
2. The trace list with filters and pages (`TraceList`, text not read, OQ-1).

**Layout regions (non-admins)**

1. Heading and short description.
2. A box with the message and two buttons.

**On-screen text (non-admins)**

- Heading: "Agent Traces"
- Description: "Trace history for agent runs."
- Box:
  - "Only administrators can view traces."
  - "A trace records each agent run, its model calls and its tool calls. Ask an administrator if you need to check one."
  - Buttons: "Chat with an agent" (goes to `/chat/agents`) and "Agent memory" (goes to `/agent-builder/memory`).

**On-screen text (admins)**

- Heading: "Agent Traces"
- Description: "Every agent run, model call, and tool call, recorded by the trace server. Open a trace to see its steps."
- List text: in `TraceList` (not read, OQ-1).

**States**

- Non-admin: the message box.
- Admin, no traces: in `TraceList` (not read, OQ-1).

**Actions**

- Admins: filter, search and page (in `TraceList`, not read, OQ-1). Opening a trace goes to `/agent-builder/traces/{traceId}`.
- Non-admins: the two buttons.

**Data on this page:** the trace summaries (rows with the trace id, name, service, start time, duration, span count, error count, agent name, model calls, and input and output tokens), and the totals. See `data.md`.

---

## 22. `/agent-builder/traces/[traceId]`

**Identity**

- Route: `/agent-builder/traces/{traceId}`
- Source: `webui/src/app/(authenticated)/agent-builder/traces/[traceId]/page.tsx`
- Component type: server component. Route parameter: `traceId`.
- Guard: the page checks the admin role itself and shows a message to non-admins. It does not redirect.

**Purpose:** Shows one trace: a summary, then the tree of steps (spans), with the selected step's details.

**Layout regions**

1. For admins: the trace view (`TraceDetailView`, text not read, OQ-1).
2. For non-admins: one message box.

**On-screen text**

- Non-admins: "Only administrators can view traces."
- Admins: the view's text, not read (OQ-1).
- Not found: "Page not found".

**States**

- Non-admin: the message.
- Unknown trace id: "Page not found".

**Actions**

- Select a step to see its details: in `TraceDetailView` (not read, OQ-1).

**Data on this page:** one trace with its steps. See `data.md`.

---

## 23. `/chat/agents`

**Identity**

- Route: `/chat/agents`
- Source: `webui/src/app/(authenticated)/chat/agents/page.tsx`
- Component type: server component. Query parameter: `agent` (optional agent id).
- Layout: full window. The page removes the frame's padding so the chat fills the screen.

**Purpose:** Chat with agents. These are the same conversations as the Agent Builder's chat, but shown outside the builder's menu, so setup, providers, policies, traces and approvals are not shown.

**Layout regions**

1. The chat workspace (`ChatWorkspace`, text not read, OQ-1). It gets the list of agents, the default agent, and whether the user is an admin (who gets an "Edit agent" link, per the page's comment).

**On-screen text**

- Browser title: "Chat".
- The workspace's text: not read (OQ-1).

**How the agent list is built**

- Prebuilt agents that are switched on.
- The user's personal agents.
- Saved agents.
- Remote (A2A) agents. Their model is shown as "A2A".
- The result is filtered to the active learning skill. A prebuilt agent that is switched off stays listed while it has chats in this skill, so those chats can still be read.

**States**

- Not read (OQ-1).

**Redirect for replaced agents**

- If `?agent=` names a replaced agent, and that agent is not in the list, the page redirects to its replacement:
  - `builtin-explain` and `builtin-feynman` → `builtin-explainer`
  - `builtin-writing-assistant` → `builtin-writer`
  - `builtin-story-time` → `builtin-language-tutor`
- If the replaced agent is still in the list, the page does not redirect. The code comment says old chats are the reason it stays.

**Actions**

- In `ChatWorkspace` (not read, OQ-1). Sending a message calls the model (see `architecture.md`).

**Data on this page:** the agents, remote agents, personal and prebuilt options, switches for the active skill, and the user's chats. Chats are kept in the agent memory database (see `data.md`).

---

## 24. `/linguistic/language-profiles`

**Identity**

- Route: `/linguistic/language-profiles`
- Source: `webui/src/app/(authenticated)/linguistic/language-profiles/page.tsx`
- Component type: server component. It does not set `force-dynamic` (see `architecture.md`).

**Purpose:** Choose the language you speak and the language you are learning. Every language tool uses this pair.

**Layout regions**

1. The profiles manager (`LanguageProfilesManager`, text not read, OQ-1). It gets the starting state and is re-read when the pair is changed or added from the navbar.

**On-screen text**

- Browser title: "Language Profiles".
- Search description (metadata title "Language Profiles | Linguistic"): "Choose your language and the one you are learning. Every language tool uses this pair."
- The manager's text: not read (OQ-1).

**States**

- Not chosen yet: the store reports `chosen` as false. The Linguistic hub then asks for a pair before it shows its tools.

**Actions**

- In `LanguageProfilesManager` (not read, OQ-1). The save function (`updateLanguageProfilesForCurrentUser`) and the read functions exist in the store.

**Data on this page:** the user's language profiles and which one is active. See `data.md`.

---

## 25. `/settings/account`

**Identity**

- Route: `/settings/account`
- Source: `webui/src/app/(authenticated)/settings/account/page.tsx`
- Component type: server component. Inside the settings layout (tabs).
- Special case: when the user must change their password, every page redirects here with `?required=password`.

**Purpose:** Shows who the user is here, what they can do, and how to keep the account safe.

**Layout regions**

1. Heading and description.
2. A notice, only when the password must be changed.
3. The profile card: username, email, roles, and a line about what the roles allow.
4. Appearance (`Appearance`, text not read, OQ-1).
5. Account security (`AccountSecurity`, text not read, OQ-1).

**On-screen text**

- Browser title: "Account" (metadata).
- Heading: "Account"
- Description: "Who you are here, what you can do, and how to keep the account safe."
- Notice (only when the password must change): "An admin set your password. Change it now so only you know it."
- Profile card:
  - Section heading: "Profile"
  - Labels: "Username", "Email", "Roles"
  - Roles: the role names as badges, or "None" if there are none.
  - Role line for admins: "You can manage users, pages and shared settings."
  - Role line for others: "Ask an admin if you need access to the Admin area."

**States**

- Normal.
- Password must change: the notice.
- No roles: "None".

**Actions**

- This page has no actions of its own. Appearance and account security are child components (not read, OQ-1).

**Data on this page:** the signed-in user's username, email and roles, and the account's password-change flag. See `data.md`.

---

## 26. `/settings/ai`

**Identity**

- Route: `/settings/ai`
- Source: `webui/src/app/(authenticated)/settings/ai/page.tsx`
- Component type: server component. Inside the settings layout.
- Design note: the file starts with an "Adopted design" comment. See `design.md`.

**Purpose:** Creates model profiles (a light one and a complex one), chooses a default for each, and sets the speech endpoints.

**Layout regions**

1. Heading and description.
2. The setup box: one line on what is missing or which defaults are in use, and a privacy line.
3. Section "Model profiles" (`ProfilesManager`).
4. Disclosure "Speech" (`SpeechSettings`). It opens by itself when speech is configured.

**On-screen text**

- Browser title: "AI Settings" (metadata). Search description: "Create light and complex model profiles, choose a default for each, and set the speech endpoints."
- Heading: "AI Settings"
- Description: "Create light and complex model profiles, choose a default for each, and set the speech endpoints."
- Setup line, one of three:
  - No profile: "No model yet. Add a profile with a model name and an API key to use AI features."
  - No complex default: "Pick a default complex model, so AI features have one to use when a page does not choose."
  - Ready: "Default complex model: {name}." followed by " Default light model: {name}." or " No default light model; complex is used for everything."
  - If the profiles cannot be checked: "Could not check your model setup. Try again in a moment."
- Privacy line: "Text you send to an AI feature goes to the endpoint of the profile that feature uses. API keys are stored encrypted on the server and are never shown again."
- Section heading: "Model profiles"
  - If the profiles cannot be read: the error text from the server, marked as an alert.
- Disclosure "Speech":
  - Heading: "Speech"
  - Status line:
    - "Configured for text to speech or transcription."
    - "Not set. Uses your default profile."
    - "Could not load speech settings."
  - Toggle labels: "Show" (closed) and "Hide" (open).
  - If the speech settings cannot be read: the error text, marked as an alert.
- Tab marks on the settings tabs (from the layout):
  - "AI and speech" carries a small dot and the words "Set up" when AI setup is incomplete. On phones the words are hidden and only screen readers hear them.
  - "Quest mode" carries "Quest system: " and "On" or "Off". On phones only "On" or "Off" is shown.

**States**

- No profiles, no complex default, or ready: the setup line, as above.
- Profiles unreadable: the alert.
- Speech not set, configured, or unreadable: the status line.

**Actions**

- Profile manager: create, edit, delete a profile, and set the default for each tier (`saveAiProfile`, `deleteAiProfile`, `setDefaultAiProfile`). Buttons not read (OQ-1).
- Speech: the settings form (`SpeechSettings`, not read, OQ-1).

**Data on this page:** the user's model profiles, defaults and speech settings. Keys are stored encrypted. See `data.md`.

---

## 27. `/settings/quest`

**Identity**

- Route: `/settings/quest`
- Source: `webui/src/app/(authenticated)/settings/quest/page.tsx`
- Component type: server component. Inside the settings layout.

**Purpose:** Turns the user's progress into a game, or keeps things plain. Both use the same record.

**Layout regions**

1. Heading and description.
2. The Quest settings form (`QuestSettingsForm`, text not read, OQ-1).

**On-screen text**

- Browser title: "Quest mode" (metadata).
- Heading: "Quest mode"
- Description: "Turn your progress into a game, or keep things plain. Both use the same record."
- Tab: "Quest mode", with "Quest system: " and "On" or "Off".
- The form's text: not read (OQ-1).

**States**

- Both switches are off until the user turns them on. The stored record is read with these defaults if nothing is saved yet.
- The game look in the rest of the app applies only when both switches are on. The code comment says the look "needs both switches. The ui choice is kept while the system is off." So turning the system off keeps the look choice.
- The form's own states were not read (OQ-1).

**Actions**

- In `QuestSettingsForm` (not read, OQ-1). The save function writes the two flags.

**Data on this page:** the user's two Quest flags. See `data.md`.
