# Requirements: platform pages (part A)

Each requirement has an ID (`PPA-FR-NN` for functional, `PPA-NFR-NN` for non-functional; PPA is the slug for this group), a status, a one-line acceptance check, and a source.

Status meanings:

- **Built:** the code does what the statement says (checked by reading the code).
- **Partial:** part is built. The rest is noted in the statement.
- **Not built:** the page or catalogue describes it, and the code does not do it yet.
- **Unknown:** the code exists, but the part that decides the result was not read in this pass.

Sources are repository paths, relative to the repository root. The short form `webui/src/app/(authenticated)/…` is written as `app/(authenticated)/…` where the context is clear.

## Admin pages

- **PPA-FR-01 (Built):** Admin pages are for admins only. A signed-in user without the admin role is sent to `/dashboard?denied=admin`.
  - Acceptance: sign in as a non-admin and open `/admin/users`. The result is `/dashboard?denied=admin`.
  - Source: `webui/src/features/identity/lib/auth-guard.ts` (`requireAdminPage`), `app/(authenticated)/admin/layout.tsx`, `app/(authenticated)/admin/users/page.tsx`.
- **PPA-FR-02 (Built):** `/admin` opens `/admin/users`.
  - Acceptance: open `/admin`. The address becomes `/admin/users`.
  - Source: `app/(authenticated)/admin/page.tsx`.
- **PPA-FR-03 (Built):** Billing says that no payment provider is connected, so nothing is charged and no invoices are sent.
  - Acceptance: with no payment provider set up, the "Payments" line reads "Not connected" with the detail "No payment provider is set up, so nothing is charged and no invoices are sent yet."
  - Source: `app/(authenticated)/admin/billing/page.tsx`, `features/admin-console/status.ts`.
- **PPA-FR-04 (Built):** Billing shows active, pending and inactive account counts from the user list.
  - Acceptance: with two active accounts, one pending and none inactive, the "Seats in use" line reads "2 active" and "1 waiting for approval, 0 inactive."
  - Source: `features/admin-console/status.ts` (`countAccounts`, `seatsStatus`).
- **PPA-FR-05 (Built):** When accounts wait for approval, the seats line links to those accounts.
  - Acceptance: the link goes to `/admin/users?status=pending`.
  - Source: `features/admin-console/status.ts` (`seatsStatus`), `app/(authenticated)/admin/users/page.tsx` (`FILTERS`).
- **PPA-FR-06 (Not built):** Billing will show the plan in use and its renewal date, the accounts in use against the plan's limit, and past invoices to download. None of these is built.
  - Acceptance (when built): the plan name and renewal date appear; the seat count shows against the limit; invoices can be downloaded.
  - Source: `app/(authenticated)/admin/billing/page.tsx` (`COMING_SOON`, the placeholder text).
- **PPA-FR-07 (Unknown):** An admin can create, edit and remove the pages listed in navigation and search.
  - Acceptance: create a page, see it in navigation and search, then remove it.
  - Source: `app/(authenticated)/admin/pages/page.tsx` mounts `AdminContainer` (`features/masteradmin/admin/components/AdminContainer`). Its behaviour was not read.
- **PPA-FR-08 (Built):** An admin can publish the dashboard announcement, and blank text removes it.
  - Acceptance: save text, and the dashboard shows it. Save blank text, and System Settings shows "Off".
  - Source: `features/announcement/actions.ts` (`saveAnnouncement`), `features/announcement/store.ts` (`readAnnouncement`, blank text returns none). The editor UI (`AnnouncementEditor`) was not read.
- **PPA-FR-09 (Built):** An admin can save or clear the shared AI key. Non-admins are refused.
  - Acceptance: a non-admin call returns "Admins only."; an admin save shows the "Key saved" line.
  - Source: `features/ai/actions/settings.ts` (`saveSharedAiSettings`, `clearSharedAiSettings`).
- **PPA-FR-10 (Built):** The shared key is never shown again after it is saved. The page shows only whether one is set.
  - Acceptance: the form receives `hasApiKey`, not the key value.
  - Source: `features/ai/types.ts` (`AiSettingsView`), `features/ai/actions/settings.ts` (`toView`).
- **PPA-FR-11 (Built):** The user list can be opened with a filter: all, active, pending or inactive. Any other value means all.
  - Acceptance: `/admin/users?status=pending` opens with the pending filter. `/admin/users?status=x` opens with all.
  - Source: `app/(authenticated)/admin/users/page.tsx` (`FILTERS`, `initialFilter`).
- **PPA-FR-12 (Built):** Admin account actions exist: create an account, reset a password, set roles, activate or deactivate, unlock, and sign out. Each one runs through a check that the caller has the admin role. A role change is logged. The code also blocks these steps:
  - removing the last active admin ("This is the only active admin. Make another admin first.");
  - an admin removing their own admin role ("You cannot remove your own admin role.") or deactivating their own account ("You cannot deactivate your own account.");
  - an admin resetting their own password here ("Change your own password in Settings > Account.").
  - Acceptance: a non-admin call fails with "Admin access is required."; a role change adds an audit entry "Changed roles"; trying to remove your own admin role is refused with the message above.
  - Source: `features/auth/actions/admin.ts` (the checks around lines 30 to 160). The buttons that call them are in `UserManagement` (not read, OQ-1).
- **PPA-FR-13 (Built):** The activity log shows the 30 newest admin entries: who, what, to what, the detail, and the time in UTC.
  - Acceptance: after a role change, the entry is at the top of the list, with the time in "YYYY-MM-DD HH:MM UTC" form.
  - Source: `features/auth/actions/admin.ts` (`getAuditLog`, which reads 30), `features/auth/lib/audit.ts`, `app/(authenticated)/admin/users/page.tsx`.
- **PPA-FR-14 (Built):** A guide explains the roles "admin", "user" and "others", and that single sign-on roles come from the identity provider.
  - Acceptance: the disclosure text matches the wording in `flow.md`.
  - Source: `app/(authenticated)/admin/users/page.tsx`.
- **PPA-FR-15 (Built):** The shared AI model line says "Not set" until a key is saved, and then shows the model name and the update date.
  - Acceptance: with no key, the line reads "Not set" with the attention mark and "Users need their own key to use AI."
  - Source: `features/admin-console/status.ts` (`sharedKeyStatus`).

## Agent Builder

- **PPA-FR-16 (Built):** `/agent-builder` sends admins to `/agent-builder/setup`. Other users with at least one agent go to `/chat/agents`, and other users without one go to `/agent-builder/setup`.
  - Acceptance: a non-admin with one saved agent opens `/agent-builder` and lands on `/chat/agents`.
  - Source: `app/(authenticated)/agent-builder/page.tsx`.
- **PPA-FR-17 (Built):** The editors for a new agent and for a saved agent are for admins only. Building from a saved shared agent is also for admins.
  - Acceptance: a non-admin opening `/agent-builder/setup/new` lands on `/dashboard?denied=admin`.
  - Source: `app/(authenticated)/agent-builder/setup/new/page.tsx`, `setup/[agentId]/page.tsx`, `setup/build/page.tsx`.
- **PPA-FR-18 (Built):** An unknown id for a saved item shows the app's "Page not found" screen.
  - Acceptance: `/agent-builder/prompts/unknown-id` shows "Page not found".
  - Source: `app/(authenticated)/agent-builder/prompts/[itemId]/page.tsx`, `skills/[itemId]/page.tsx`, `setup/[agentId]/page.tsx`, `setup/build/page.tsx`, `traces/[traceId]/page.tsx`.
- **PPA-FR-19 (Built):** Prompt Studio: list, create, save a new version, restore an older version, and delete.
  - Acceptance: save twice, then restore version 1. The history gets a version noted "Restored from v1".
  - Source: `app/(authenticated)/agent-builder/prompts/` (pages), `features/agent-builder/lib/prompt-studio.ts`, `features/agent-builder/lib/studio.ts` (`restore`). Whether creating or deleting is limited to admins is OQ-10 in the README.
- **PPA-FR-20 (Built):** Skill Studio: the same list, create, version, restore and delete as Prompt Studio.
  - Acceptance: as PPA-FR-19, on `/agent-builder/skills`.
  - Source: `app/(authenticated)/agent-builder/skills/`, `features/agent-builder/lib/skill-studio.ts`, `features/agent-builder/lib/studio.ts`.
- **PPA-FR-21 (Built):** An admin can start a new agent from a template, a saved prompt, or a saved skill.
  - Acceptance: `/agent-builder/setup/new?prompt=<id>` opens the editor with that prompt's content as the instructions.
  - Source: `app/(authenticated)/agent-builder/setup/new/page.tsx`, `prompts/[itemId]/page.tsx` (the "Use in a new agent" link).
- **PPA-FR-22 (Built):** Each agent's abilities can be switched per user: memory, profile and dashboard.
  - Acceptance: `setAgentAbility` stores the switch for the signed-in user only.
  - Source: `features/agent-builder/actions/memory-actions.ts` (`setAgentAbility`), `features/agent-builder/lib/memory-text.ts` (`ABILITIES`). The memory manager UI was not read.
- **PPA-FR-23 (Built):** The profile text (`profile.md`) is saved for the user and read by agents that have the profile ability on.
  - Acceptance: save the profile, reload, and the text is there. An agent without the profile ability does not get it (the ability check is in the agent runtime, not read).
  - Source: `app/(authenticated)/agent-builder/profile/page.tsx`, `features/agent-builder/actions/memory-actions.ts` (`loadProfile`, `saveMemoryFile`).
- **PPA-FR-24 (Built):** Each learning skill has its own notes file (`subject.md`). With no learning skill, the page asks the user to add one.
  - Acceptance: with no learning skills, `/agent-builder/subject` shows "No skills yet".
  - Source: `app/(authenticated)/agent-builder/subject/page.tsx`, `features/agent-builder/lib/memory-text.ts` (`subjectFileKey`).
- **PPA-FR-25 (Built):** The noticeboard keeps items under "Open", "Done" and "Dismissed". Each item keeps its id.
  - Acceptance: a line `- [id] title | from | date | note | outcome` under "## Open" is read as an open item with that id.
  - Source: `features/agent-builder/lib/memory-text.ts` (`DASHBOARD_STATUSES`, `parseDashboard`, `formatDashboard`), `features/agent-builder/actions/memory-actions.ts`.
- **PPA-FR-26 (Built):** The by-skill page turns agents on or off for each learning skill. The coach and always-on agents are locked.
  - Acceptance: the coach row says "The coach belongs to this skill."; an always-on row says "Always on.".
  - Source: `app/(authenticated)/agent-builder/by-skill/page.tsx`.
- **PPA-FR-27 (Built):** All ready-made (prebuilt) agents start on. A user can switch any of them off for themselves.
  - Acceptance: switch one off. It is not offered in Chat unless it has chats in the active skill.
  - Source: `features/agent-builder/lib/prebuilt-store.ts`, `app/(authenticated)/agent-builder/prebuilt/page.tsx`, `app/(authenticated)/chat/agents/page.tsx`.
- **PPA-FR-28 (Built):** A user can set a prebuilt agent's model and prompt for themselves only.
  - Acceptance: `setPrebuiltSettings` stores `profileId` and `instructions` under the signed-in user. Another user does not see them.
  - Source: `features/agent-builder/lib/prebuilt-store.ts` (`PrebuiltSettings`), `prebuilt/page.tsx` (file comment). The controls were not read.
- **PPA-FR-29 (Unknown):** A user can have at most 100 personal agents. Names are at most 60 characters and descriptions at most 200.
  - Acceptance: the 101st agent is refused. A 61-character name is refused.
  - Source: `features/agent-builder/lib/personal-model.ts` (`MAX_PERSONAL_AGENTS`, `PERSONAL_LIMITS`). The constants were read; the code that checks them was not traced.
- **PPA-FR-30 (Unknown):** A user can add a remote (A2A) agent by address, see its card and skills, and chat with it. Errors are shown if the address is bad.
  - Acceptance: add a valid address and see the name and skills. Add an invalid address and see a plain error.
  - Source: `app/(authenticated)/agent-builder/a2a/page.tsx`, `features/agent-builder/lib/a2a-agent-store.ts`. The manager (`A2AAgentsManager`) and the fetch were not read (OQ-3).
- **PPA-FR-31 (Built):** Admin approvals: the page lists paused tool calls for admins only. For others, no requests are loaded.
  - Acceptance: a non-admin opening the page gets an empty list.
  - Source: `app/(authenticated)/agent-builder/admin-approvals/page.tsx`. The decision buttons were not read (OQ-2).
- **PPA-FR-32 (Built):** Traces are for admins only. Non-admins see a message with two links. Admins get a filtered list of 25 per page.
  - Acceptance: a non-admin sees "Only administrators can view traces.". An admin with `?errors=1` sees only traces with errors.
  - Source: `app/(authenticated)/agent-builder/traces/page.tsx`, `features/agent-builder/lib/trace-store.ts` (`listTraces`).
- **PPA-FR-33 (Built):** One trace is shown to admins, with its steps. Non-admins see the message. An unknown id shows "Page not found".
  - Acceptance: an admin opens a known id and sees the trace view. A non-admin sees the message.
  - Source: `app/(authenticated)/agent-builder/traces/[traceId]/page.tsx`, `features/agent-builder/lib/trace-store.ts` (`getTrace`).
- **PPA-FR-34 (Built):** Chat lists the switched-on prebuilt agents, the user's personal agents, saved agents and remote agents, for the active learning skill.
  - Acceptance: an agent that is not in the active skill is not listed.
  - Source: `app/(authenticated)/chat/agents/page.tsx`.
- **PPA-FR-35 (Built):** An old link to a merged agent goes to its replacement, when the merged agent is not in the list. Four ids are mapped.
  - Acceptance: `/chat/agents?agent=builtin-explain` with no matching agent in the list goes to `/chat/agents?agent=builtin-explainer`.
  - Source: `app/(authenticated)/chat/agents/page.tsx`, `features/agent-builder/lib/replaced-agents.ts`.
- **PPA-FR-36 (Built):** Older personas and Tutor Chat sessions are brought across once for each user. A failed import is tried again on the next load.
  - Acceptance: after one load, a second load does not repeat the import (the flag is set when it finishes).
  - Source: `features/agent-builder/lib/personal-import.ts` (`importPersonas`), `features/agent-builder/lib/tutor-import.ts` (`importTutorSessions`).
- **PPA-FR-37 (Partial):** Language profiles: the user chooses a language they speak and the one they are learning, with a level and a goal. One profile is active. The pair counts as chosen only when the user picks it.
  - Acceptance: a new user sees `chosen` as false until they pick a pair.
  - Source: `features/linguistic/language-profiles/types.ts`, `features/linguistic/language-profiles/lib/profiles-store.ts`. The store and types are built. The manager screen (`LanguageProfilesManager`) was not read.

## Account and settings

- **PPA-FR-38 (Built):** The account page shows the username, email and roles, and says what the roles allow.
  - Acceptance: an admin sees "You can manage users, pages and shared settings."; others see "Ask an admin if you need access to the Admin area.".
  - Source: `app/(authenticated)/settings/account/page.tsx`.
- **PPA-FR-39 (Built):** A user who must change their password is sent to `/settings/account?required=password` from every page in this half. The account page then shows the notice.
  - Acceptance: set the password-change flag, open `/dashboard`, and land on the account page with "An admin set your password. Change it now so only you know it.".
  - Source: `features/identity/lib/auth-guard.ts` (`requireAccountReady`), `app/(authenticated)/settings/account/page.tsx`.
- **PPA-FR-40 (Built):** The AI settings page gives one setup line: no profile yet, no default complex model yet, or ready with the default names.
  - Acceptance: with no profiles, the line reads "No model yet. Add a profile with a model name and an API key to use AI features.".
  - Source: `features/settings/lib/setup-status.ts` (`aiSetup`, `aiSetupMessage`), `app/(authenticated)/settings/ai/page.tsx`.
- **PPA-FR-41 (Built):** The AI settings page states where text goes and how keys are kept.
  - Acceptance: the privacy line is shown in the form: "Text you send to an AI feature goes to the endpoint of the profile that feature uses. API keys are stored encrypted on the server and are never shown again."
  - Source: `app/(authenticated)/settings/ai/page.tsx`, `features/ai/lib/store.ts` (`encryptSecret`).
- **PPA-FR-42 (Built):** The "AI and speech" tab shows "Set up" when AI setup is incomplete.
  - Acceptance: with no profiles, the tab shows the mark.
  - Source: `features/settings/lib/setup-status.ts` (`aiNeedsSetup`), `app/(authenticated)/settings/layout.tsx`, `features/settings/settings-tabs.tsx`.
- **PPA-FR-43 (Built):** The speech section is collapsed unless speech is configured. It then opens by itself.
  - Acceptance: with no speech configured, the status reads "Not set. Uses your default profile." and the section is closed.
  - Source: `app/(authenticated)/settings/ai/page.tsx`.
- **PPA-FR-44 (Built):** Quest mode has two switches, stored per user. The game look applies only when both are on.
  - Acceptance: with the system switch on and the look switch off, the look does not apply.
  - Source: `features/activity-log/lib/settings.ts` (`toQuestSettings`, `questLook`), `features/activity-log/lib/store.ts`, `app/(authenticated)/layout.tsx` (the `data-quest-ui` attribute).
- **PPA-FR-45 (Built):** The Quest mode tab shows "On" or "Off".
  - Acceptance: with the system switch on, the tab shows "Quest system: On" (on phones, "On").
  - Source: `features/settings/settings-tabs.tsx`, `features/settings/lib/setup-status.ts` (`questLabel`).

## Pages shared by the whole signed-in area

- **PPA-FR-46 (Built):** An unexpected error shows "Something went wrong", with "Try again" and "Go to Dashboard".
  - Acceptance: an error in a page shows the screen, with the reference number when there is one.
  - Source: `app/(authenticated)/error.tsx`.
- **PPA-FR-47 (Built):** An unknown address shows "Page not found", with "Go to Dashboard" and "Browse tools".
  - Acceptance: `/admin/unknown` shows the screen.
  - Source: `app/(authenticated)/not-found.tsx`, `features/common/components/NotFoundPage.tsx`.

## Non-functional needs

- **PPA-NFR-01 (Built):** Accessibility: read errors use `role="alert"`, so screen readers announce them.
  - Acceptance: the user list error, the audit error, the AI profiles error and the speech error each have `role="alert"`.
  - Source: `app/(authenticated)/admin/users/page.tsx`, `admin/settings/page.tsx`, `settings/ai/page.tsx`.
- **PPA-NFR-02 (Built):** Accessibility: the loading state is announced, and the spinner stops for people who prefer reduced motion.
  - Acceptance: the loading screen has `role="status"` and the words "Loading..."; the spinner has no animation with reduced motion.
  - Source: `app/(authenticated)/loading.tsx`.
- **PPA-NFR-03 (Built):** Touch size: buttons are at least 44 pixels tall on phones.
  - Acceptance: buttons on these pages use the 44-pixel height on phones (`h-11`).
  - Source: for example `app/(authenticated)/agent-builder/by-skill/page.tsx`, `agent-builder/prompts/[itemId]/page.tsx`. Sizes come from the class names; no rendered measurement was taken (OQ-8).
- **PPA-NFR-04 (Built):** Privacy: API keys are stored encrypted and are not sent to the browser. The agent view removes the key, and MCP tokens appear only as "has a token".
  - Acceptance: a saved agent's key and token values do not appear in the page data.
  - Source: `features/ai/lib/store.ts`, `features/ai/types.ts`, `features/agent-builder/lib/agent-store.ts` (`toPublicAgent`, `PublicMcpServer`).
- **PPA-NFR-05 (Built):** Ownership: per-user data is read and written for the signed-in user only. The username comes from the session, not from the browser, and folder names are checked before use.
  - Acceptance: a user cannot read another user's folder by changing a value in the request. A name with "../" is refused.
  - Source: `features/identity/lib/auth-guard.ts` (`validateIdentity`), `features/user-data/lib/user-data-store.ts` (`fileFor`, `SAFE_SEGMENT`).
- **PPA-NFR-06 (Built):** Freshness: all pages in this half read their data on each request, except the language profiles page.
  - Acceptance: a change saved in one tab shows on reload in another tab.
  - Source: `export const dynamic = "force-dynamic"` in the page files (see `architecture.md`).
- **PPA-NFR-07 (Unknown):** Retention: the activity log keeps every entry (the code has no trim), and no rule says how long user records, traces or chats are kept.
  - Acceptance (when decided): a written retention period for each store, and a trim or delete that follows it.
  - Source: `features/auth/lib/audit.ts` (append only), `features/agent-builder/lib/trace-store.ts`. The policy is not in the code.
- **PPA-NFR-08 (Unknown):** Dates: the studio pages format dates with the server's default, so the time zone can differ for the person using the page.
  - Acceptance (when decided): all dates show in one time zone, with the zone named.
  - Source: `app/(authenticated)/agent-builder/prompts/[itemId]/page.tsx`, `skills/[itemId]/page.tsx` (`toLocaleString`). See OQ-11 in the README.
- **PPA-NFR-09 (Unknown):** Language: all text in these pages is in English. No translation layer was seen, and no request for other languages was found in the catalogue or brief.
  - Acceptance (when decided): a stated language policy.
  - Source: the page files (text in English). Not decided in the code.
