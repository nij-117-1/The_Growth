# Agent design standard

Status: draft v0.1. This is a living document. Every change goes in the change log at the end.

Related documents:

- `AGENT_BUILDER_FEATURES.md`: the feature reference. What each Agent Builder feature is, where it lives, and which kinds of agent can use it.
- `APP_DESIGN_STANDARD_FEATURES.md`: the app-wide standard (skill badge, time on app, scoring).
- `APP_AGENT_CATALOGUE_REVIEW.md`: the review of which apps become agents.
- `webui/src/features/agent-builder/README.md`: the developer source of truth for the code. If this document and that README disagree, the README and the code win, and this document should be fixed.

## 1. Purpose

Set one way to design, build, test, and release an agent, so that:

- each agent does one job well, and its instructions say so,
- every agent is safe by default: read first, write only with approval, no deletes,
- every agent is checked for UI and UX, and has tests, before it is shared,
- the user always knows which agent they are talking to, which skill it belongs to, and which model it uses.

## 2. Kinds of agent

Choose the kind first. The kind decides which features exist (see the matrix in `AGENT_BUILDER_FEATURES.md`).

- **Prebuilt (built-in):** defined in code under `prebuilt/agents/`. Switched on for every user, and each user can switch it off. Use for general jobs that all users need. It runs with the user's own model.
- **Skill coach:** one per skill (`builtin-coach-<skillId>`), built from the skill at read time. Switched off until the user turns it on. Use only for a skill's own learning goal.
- **Saved (shared):** created by an administrator, stored in `agents.json`, shared with users. Use when the job is for many users and needs MCP tools, sub-agents, or a model chosen by the administrator.
- **Personal:** a user's own instructions and model settings, with no tools. Visible only to its owner. Use for private helpers and personal writing styles.
- **Remote (A2A):** another service's agent, called through its agent card. Use when the agent lives outside this app. It has no memory, canvas, or custom cards.

Default choice: a new job becomes a **prebuilt** agent if all users need it, and a **personal** agent if only one person does. Use **saved** only when an administrator must control the tools or the model.

## 3. Required fields

Every agent must have, before it is shared:

- **Name:** short, plain, and unique within its kind.
- **Description:** one sentence that says what the agent is for. It appears on the card and in the empty chat.
- **Instructions:** see section 4.
- **Starters:** up to four concrete example prompts that a new user could send as they are.
- **Model:** a model profile chosen on purpose. If left unset, the agent follows the user's chat model. Do not put API keys in instructions or fields.

Optional, and only when needed: a start form (ask before the first message), settings per chat, follow-ups, key concepts, memory, profile and dashboard access, canvas, custom cards, MCP tools, sub-agents, and skills.

## 4. Instructions

- **Role in one line.** "You are a writing editor for short business emails."
- **Scope.** What the agent does, what it does not do, and what it should do when a request is outside its scope (say so, and suggest another agent).
- **Sections.** Use `## Heading` sections. The Build with AI deck and the card view both split on headings, so a clear heading structure also makes the agent easier to read and test.
- **Output.** Say the shape of the reply: short answer first, steps as a numbered list, or a table only when the user asks for one.
- **Questions.** Say when to ask before acting, and how many questions to ask at once.
- **Limits.** Say what to do with personal or sensitive data: do not repeat it unless the user asks, and never store it in a memory file that the user did not agree to.
- **No secrets, no private data.** Instructions are shown to administrators in traces and in the editor. Do not paste personal data into them.
- **Keep it short.** Long instructions cost tokens on every message. Move reusable text into a saved prompt or a skill, and link to it.

## 5. Tools and safety

- **Read first.** An agent starts with read tools. A write tool is added only when the job needs it.
- **Writes need approval.** Use `writeTool` for any change. Set the approval level per tool:
  - `user`: the person approves in the chat. Use for changes to the user's own data.
  - `admin`: an administrator approves on the Admin Approvals page. Use for changes that affect other people, cost money, or reach an outside system.
  - `both`: the user approves first, then an administrator. Use for the most sensitive tools.
- **No delete tools.** No agent deletes data. If the job seems to need deletion, the agent should tell the user to do it in the app.
- **Identity from the session.** A tool takes the username from the signed-in session, never from a value the model sets.
- **Tools act only on the user's own data.** Each user's agent reads and writes that user's files only.
- **Keep the tool list short.** Each extra tool adds to the prompt and to the chance of a wrong choice. Start with the fewest tools that do the job.

## 6. Memory, profile, canvas, and cards

- **Memory:** turn on only when the agent must remember things across chats for the same user. Memory is per user and per agent, and the user can edit or delete it. Say in the instructions what is worth remembering.
- **Profile and dashboard:** turn on only when the agent must read or update the user's shared profile or noticeboard. Built-in agents may use all three. Saved agents only where the administrator allows it.
- **Canvas:** use when the output is a document that changes over several turns (a plan, an essay, a set of notes). The user can switch it on or off in each chat. Do not use it for a short answer.
- **Custom cards:** use when a reply is a structured view (a table of steps, a checklist). A card only shows data. It changes nothing, so it needs no approval. Keep to at most eight cards.

## 7. Skill scope

- Chats and memory of most agents are kept per skill (master subject). A user can turn an agent off for one skill.
- A skill coach belongs to its own skill. Its tools stay on that skill, whichever skill is active.
- Design an agent so that it still makes sense when used under a skill. Do not hard-code the name of one skill in the instructions. If it needs the active skill, use the skill's data through the tools.

## 8. Sub-agents and skills

- **Sub-agents** are for a clear specialist job that the main agent should not do itself. Keep them acyclic. The app blocks loops, and a loop should be fixed in the design, not left to the check.
- Sub-agents have no canvas and no custom cards. Design the main agent to show results, not the sub-agent.
- **Agent skills** (the on-demand instruction files) are for long instructions the model reads only when they match. Use them instead of making the main instructions very long.

## 9. Privacy and transparency

- Say in the UI that the agent uses the user's AI model, and what data goes to it. This is required for every agent page.
- Mark AI output as AI-generated, and let the user regenerate or correct it.
- Keep the user's text out of logs and labels. Trace labels are for the agent's job, not for the user's words.
- Personal agents are never traced, and the built-in Assistant is untraced. Check that a new agent follows the trace rule that fits its data. If in doubt, mark it untraced and say so in the review.
- Administrators can read traces for traced agents. Do not design an agent that sends secrets or personal records through a trace.

## 10. UI standard for agent pages

These rules come from the webui `AGENTS.md` and the agent pages. They apply to every agent page and every agent card. A page marked `Adopted design` is not failed or changed back for differing from house style; accessibility, keeping input and data, and not misleading the user still apply.

- **Title is the header.** The agent's name is the page header, directly under the top navbar.
- **Skill badge.** The navbar shows the skill that activated the agent. A general agent shows "General". A coach shows its own skill.
- **Purpose line.** One line under the title, the same as the description.
- **Desktop first.** Lay out for a 1366 by 768 window and a 1920 wide monitor first. Use the desktop template of `screen-fix`, then the mobile template.
- **One primary action** per view, in a predictable place.
- **Every state.** Empty (with a real example), loading (name the step, keep the input visible), error (plain message, input kept), and success (next actions: copy, regenerate, save).
- **Touch targets** of at least 44px on phones.
- **Theme tokens** (`bg-card`, `text-muted-foreground`, `border-border`, `ring-ring`). No new hard-coded colours. Check light and dark mode.
- **Destructive actions** need a confirm that names the object, or an undo. Use the two-tap pattern.
- **Accessibility:** keyboard reachable, visible focus ring, `aria-label` on icon-only buttons, `role="alert"` for errors, `role="status"` for progress, and respect reduced motion.

## 11. Building an agent

1. **Define the job.** Write the description and the starters first. If the job cannot be said in one sentence, split it into two agents.
2. **Choose the kind** (section 2) and the features (section 3). Turn on only what the job needs.
3. **Write the instructions** (section 4) with `##` sections.
4. **Add tools** only as needed (section 5), with the right approval level.
5. **Test in the draft.** The test panel runs an unsaved draft. The preview runs no tools, sub-agents, memory, or threads, so check tool behaviour in a saved or prebuilt agent instead.
6. **Check the UI** with `screen-fix`. Record the status: `Pass`, `Partial`, or `Not checked`, with the file evidence.
7. **Write test cases** with the `test-automation` skill. Cover the happy path, the scope rule, the off switch, approval gating for each write tool, and the error path. Keep them next to the code as `*.test.ts`, using `node:test`.
8. **Check the trace rule and data rule** (section 9).
9. **Review as an administrator** for a shared agent. Check the approval levels and the memory and profile switches.
10. **Release** and add a line to the change log of the agent's README.

## 12. Definition of done

An agent is ready when all of these are true:

- [ ] Kind chosen and recorded; features are only the ones the job needs.
- [ ] Name, one-line description, up to four starters, and a model choice are set.
- [ ] Instructions have a clear role, scope, output shape, and a refusal for out-of-scope requests.
- [ ] Every write tool has `writeTool` and an approval level. No delete tools. Username comes from the session.
- [ ] Memory, profile, dashboard, canvas, and cards are on only where they are needed.
- [ ] Sub-agents, if any, are acyclic and tested.
- [ ] Title header, skill badge, and purpose line are shown under the navbar.
- [ ] Desktop and phone layouts were reviewed; every state is shown; touch targets are 44px.
- [ ] The UI says which AI model is used and what data is sent.
- [ ] Test cases exist, pass, and fail when the behaviour they check is broken.
- [ ] `npx tsc --noEmit -p .` from `webui/` shows no errors in `src`.
- [ ] The change is in the change log.

## 13. Anti-patterns

- An agent that does everything. Split it.
- Instructions that are one long paragraph with no headings.
- Write tools with no approval level, or a delete tool.
- A model choice or API key typed into instructions.
- Memory turned on for everything "just in case".
- A canvas for a one-line answer, or cards for plain text.
- A sub-agent that calls the main agent back.
- Hard-coding one skill's name into a shared agent.
- Shipping with no test cases, or with tests that always pass.

## 14. Open questions

1. Should the **test panel** show which tools would run, before the user saves the agent?
2. Should saved agents get the **settings, follow-ups, and key concepts** that prebuilt agents already have? `AGENT_BUILDER_FEATURES.md` lists this as a gap.
3. Should a **personal** agent be allowed a read-only tool on the user's own notes, or stay tool-free?
4. Should **approval levels** have a default for new write tools, so that a new tool is never left open by mistake?

## 15. Change log

- 2026-12-27: first draft. Kinds, required fields, instruction rules, tools and approvals, memory and canvas and cards, skill scope, UI standard, build steps, and definition of done.
