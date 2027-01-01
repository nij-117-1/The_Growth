# Platform: Chat, Agent Builder and Admin

- **Area:** the chat helper, the agent workshop and the admin pages. Routes: `/chat` and under it, `/agent-builder` and under it, `/admin` and under it. Also the site root, sign-in, sign-up and the catch-all.
- **Common changes:**
  - These are not training apps. No Finish panel, skill switch or Practice/Test switch, except the open point on chat exercises under `/chat/agents`.
  - Opening a page or talking to an agent gives no XP.
  - No time beat on admin pages. Time for chat and agent pages is not set (see Open questions).
  - No G merge group holds any of these routes. Agent groups A01 to A08 are not approved: every Decision cell is empty.
  - Chat and Agents stay in the top bar, and Admin stays for admins (S12, see `core.md`). S12 updates any link on these pages that points to a moved address.
  - Keep who may see what as it is. Code paths below are under `webui/src/`.

## / — Site root: no change (signed-in users go to `/dashboard`, others to sign in; `app/page.tsx`)

## /login — Sign in: no change (password sign-in; `app/login/page.tsx`)

## /register — Create an account: no change (an admin must activate it; `app/register/page.tsx`)

## /[...catchAll] — Unknown address: no change (shows "not found"; `app/(authenticated)/[...catchAll]/page.tsx`)

## /chat — Chat address: no change (redirects to `/chat/agents` and keeps the query; old `?session=` links go to `/chat/tutor`)

## /chat/agents — Chat

- Today: one chat for prebuilt, own, shared, personal and remote agents, with each skill's coach. Chats and memory are kept per active skill.
- Code: `app/(authenticated)/chat/agents/page.tsx`, `features/agent-builder/components/chat/`, `app/api/agent-builder/chat/route.ts`, `features/agent-builder/prebuilt/`.
- Loop: none. It is the helper you call from anywhere. An ended exercise is Practise.
- XP: talking gives none. Work that agent tools finish gives none today; S01 and S01A add it. A finished exercise with Sparring Partner, Interview Coach, Quiz Master or Language Tutor is judged and logged once per chat and day (S11A). The log key is not set.
- Skill: skill switch no, subskill no. Chat already follows the active skill. Practice/Test no.
- Merge: A01 to A08, only if approved. They change the agent list, not this address.
- Change:
  - [ ] Task and habit changes made by agents write to the log (`prebuilt/agents/productivity/tasks.ts`, `habits.ts`). The skill coach uses the same task tools.
  - [ ] Roadmap, study task, skill tree, milestone, memory grade, question and practice-session tools write to the log with the same key as the screen action (`prebuilt/agents/learning/planner.ts`, `coach.ts`, `memory.ts`, `productivity/growth.ts`).
  - [ ] Skill coach gets read-only tools for rank, today's quests, time, next trial and learning notes (`prebuilt/agents/skill-coach.ts`). It says when a trial looks within reach and never shows trial tasks.
  - [ ] The coach links to the right app. It never gives XP, passes a trial or ticks a quest. Its links into training apps carry `?skill=`.
  - [ ] Let the person end an exercise with one of the four agents. A separate judge reads it, not the agent that chatted. All four are defined in `prebuilt/agents/explore.ts`. The screen part is in `components/chat/`, which S11A does not own.
  - [ ] Update the lines in those agents' instructions that contradict this, such as "This chat does not save scores".
  - [ ] Only if an agent group is approved: old chats open, memory is kept, old `?agent=` links reach the new agent, every tool stays (`lib/replaced-agents.ts`).
- Design: keep the full-height chat. For a judged exercise, DESIGN.md's Finish panel with "Judged by AI" fits; S11A does not say where the result shows. Phone: panel under the last message, buttons full width. Desktop: same, inside the conversation column. Skill coach answers stay plain chat.
- Step: S01, S01A, S11A, S12, S12A.
- Done when: doing the same thing on screen and in chat gives one log entry. Only talking gives 0 XP. Ending one exercise twice on one day logs once. The coach names the same three quests Today shows.

## /chat/personas — Old personas address: no change (redirects to `/chat/agents`)

## /chat/tutor — Old tutor address: no change (redirects to the Tutor agent and keeps a saved session)

## /agent-builder — Agents entry: no change (redirects admins, and users with no shared agent, to `/agent-builder/setup`; other users to `/chat/agents`)

## /agent-builder/a2a — Remote agents: no change (connects agents that run elsewhere; only admins manage them; no XP)

## /agent-builder/admin-approvals — Admin approvals: no change (admins decide on paused tool calls; nothing of the admin's is logged)

After S01 and S01A, an approved tool call logs for the person who started the chat, never for the admin. The run already continues for that person (`actions/admin-approval-actions.ts`).

## /agent-builder/by-skill — Agents by skill

- Today: turn agents on or off per skill, and read the skill's shared notes.
- Code: `app/(authenticated)/agent-builder/by-skill/page.tsx`, `features/agent-builder/components/agents-by-skill.tsx`, `lib/skill-scope.ts`.
- Loop: Plan.
- XP: none.
- Skill: it is already per skill. No switch. Practice/Test no.
- Merge: A01 to A08, only if approved: the list shows the merged agents.
- Change:
  - [ ] Only if an agent group is approved: a person's on or off choice and "only this skill" choice carry over to the new agent id. S12A does not name this; see Open questions.
- Design: current layout.
- Step: S12A.
- Done when: after a merge, each skill offers the same abilities as before.

## /agent-builder/chat — Old agent chat address: no change (redirects to `/chat/agents` and keeps the query)

## /agent-builder/dashboard — Agent noticeboard: no change (topics and notes shared with agents; not the Today page; no XP)

## /agent-builder/memory — Agent memory

- Today: see and edit what each agent remembers, per skill, and choose what it may use.
- Code: `app/(authenticated)/agent-builder/memory/page.tsx`, `features/agent-builder/components/memory/`, `lib/memory-store.ts`.
- Loop: none.
- XP: none.
- Skill: follows the active skill already. No switch. Practice/Test no.
- Merge: A01 to A08, only if approved.
- Change:
  - [ ] Only if an agent group is approved: old memory of every merged agent is kept and readable (S12A).
  - [ ] Keep learning notes out of agent memory. They are a separate file, read and deleted on the skill record.
- Design: current layout.
- Step: S12A.
- Done when: after a merge, no saved memory is missing.

## /agent-builder/prebuilt — Prebuilt agents

- Today: ready-made agents, all on from the start, each with its own switch, model and prompt per user.
- Code: `app/(authenticated)/agent-builder/prebuilt/page.tsx`, `features/agent-builder/components/prebuilt-agents.tsx`, `prebuilt/registry.ts`, `lib/prebuilt-store.ts`.
- Loop: none.
- XP: none.
- Skill: no. Practice/Test no.
- Merge: A01 to A08, only if approved. Replaced agents are not listed.
- Change:
  - [ ] Only if a group is approved: one card for the merged agent. Carry over each user's off switch, model and edited prompt. S12A does not name these; see Open questions.
- Design: current card grid.
- Step: S12A.
- Done when: old chats open and old agent links reach the new agent.

## /agent-builder/profile — My profile (for agents): no change (edits `profile.md`, the background agents read)

The new Profile page (S08A, in `core.md`) is a different thing. The two names need telling apart; see Open questions.

## /agent-builder/prompts — Prompt Studio: no change (library of prompts with versions; building is not training, no XP)

## /agent-builder/prompts/[itemId] — One prompt: no change (edit and restore versions; no XP)

## /agent-builder/setup — My agents

- Today: own and shared agents, with links to the editors. "Build with AI" and "Edit as cards" link to `/agent-builder/setup/build`.
- Code: `app/(authenticated)/agent-builder/setup/page.tsx`, `features/agent-builder/components/agents-manager.tsx`, `components/personal/personal-agents.tsx`.
- Loop: none.
- XP: none. Making an agent is not finished training.
- Skill: no. Practice/Test no.
- Merge: none. Agents people built themselves do not change.
- Change:
  - [ ] None for leveling.
  - [ ] Separate fault: there is no page file for `/agent-builder/setup/build`, so those links fall into `setup/[agentId]`, which is admin only and finds no agent called "build". `components/deck/deck-builder.tsx` is used by no page. The `build/` line in `.gitignore` matches that folder, so the file was probably never committed.
- Design: current layout.
- Step: no step yet.
- Done when: the owner has decided about the missing page.

## /agent-builder/setup/[agentId] — Edit an agent: no change (admins only; edit and test one saved agent; test runs give no XP)

## /agent-builder/setup/new — New agent: no change (admins only; built from a template, prompt or skill; no XP)

## /agent-builder/skills — Skill Studio: no change (agent instruction files with versions; no XP)

"Skill" here means an agent ability, not a person's skill. S12 and S13 must not mix them on screen.

## /agent-builder/skills/[itemId] — One agent skill: no change (edit and restore versions; no XP)

## /agent-builder/subject — Skill notes: no change (one `subject.md` per skill for its agents; not the learning notes; no XP)

## /agent-builder/traces — Agent traces: no change (admins only; list of agent runs)

The skill coach is untraced. Keep it so when it gets the new tools, because they read ranks and learning notes.

## /agent-builder/traces/[traceId] — One trace: no change (admins only; steps of one run)

## /admin — Admin entry: no change (redirects to `/admin/users`; the layout checks the admin role)

## /admin/billing — Billing: no change (states that no payment provider is connected, with seats and model usage)

## /admin/pages — Page manager

- Today: create, edit and remove the pages listed in navigation and search.
- Code: `app/(authenticated)/admin/pages/page.tsx`, `features/masteradmin/admin/`.
- Loop: none.
- XP: none.
- Skill: no. Practice/Test no.
- Merge: none.
- Change:
  - [ ] When addresses move, saved page entries that point to old ones still work, through a redirect or an update. No saved data is dropped.
- Design: current grouped list.
- Step: S12.
- Done when: every saved page entry opens the right tab in one redirect.

## /admin/settings — System settings: no change (dashboard announcement and shared AI key; S09 keeps the announcement visible on Today)

## /admin/users — User management: no change (approve accounts and set roles; sign-in stays as it is, D7)

## Open questions

- Missing page `/agent-builder/setup/build`: restore it, or remove the links and the unused card builder? Check `.gitignore` either way.
- Chat exercises (S11A): which log key, area, difficulty and skill? Difficulty must be fixed before the work starts. Where do the "End exercise" button and the result show, and who owns those chat files?
- Do chat and agent pages count as time invested, also during a judged exercise?
- Two profiles: agents' `profile.md` ("My profile") and "About you" on the new Profile page. One text or two?
- The skill coach records a percent "distance to the goal" on the skill board. Keep it next to code-given ranks?
- Agent merges: S12A does not say that per-user switches, model choices, edited prompts and per-skill choices carry over.
