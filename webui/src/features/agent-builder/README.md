# Agent Builder

An agent is an AI assistant set up once for a job: tell it what to do, test it, then use it in Chat.

## Where things are

- `components/agents-manager.tsx`: the "My agents" list.
- `components/editor/agent-editor.tsx`: the create and edit page. `components/editor/test-panel.tsx`: the test beside it.
- `components/markdown-editor.tsx`: the Write and Preview box for instructions, prompts, and skills.
- `app/api/agent-builder/preview/route.ts`: runs an unsaved draft.
- `lib/model-fields.ts` and `lib/parse-skills.ts`: shared by the save action and the preview route.

## Build with AI

- `/agent-builder/setup/build` turns an idea into cards (`components/deck/`). `?mine=<id>` opens a personal agent, `?agent=<id>` a shared one (administrators).
- Cards are only a view of the instructions: one `## Heading` section each (`lib/persona-deck.ts`, tested by `persona-deck.test.ts`). Text that matches no card stays as an extra card.
- Saving an existing shared agent changes its name, description, instructions, and starters only.

## Prebuilt agents

- Defined in `prebuilt/` (`types.ts` is the contract, `registry.ts` the list, one file per area under `agents/`). They are not stored in `agents.json`.
- Each user switches them on (`lib/prebuilt-store.ts`). They run with that user's model (`lib/resolve-agent.ts`), and the runtime is cached per user.
- Tools take the username from the session, never from the model. Use `writeTool` for any change, so the user approves it first. No tool deletes.
- Find a chat agent with `resolveAgent`, not `getAgent`, so both kinds work.

## Model and system prompt of a prebuilt agent

Each user can pick a model profile and edit the system prompt, when switching the agent on or from **Settings** on its card (`lib/prebuilt-store.ts`). Without a choice it follows the Chat page's model and the app's prompt. An edited prompt replaces the app's text, so later app changes to it do not reach that user until they reset it; the standing rules are still added. A skill coach takes a model only, because its prompt is built from the skill.

## Skill coaches

- Skills keep agents apart (`lib/skill-scope.ts`). Chats and memory are per skill; the oldest skill keeps what was saved before (untagged threads, `agents/<id>/`), others use `agents/<id>/skills/<skillId>/`. A user can turn an agent off for a skill (`agent-builder.skills-off`); a coach is only in its own skill. The profile, noticeboard and ability switches stay shared. Chat rooms are not scoped.
- One coach per skill (master subject), id `builtin-coach-<subjectId>` (`lib/coach-id.ts`). It is built from the skill at read time (`prebuilt/agents/skill-coach.ts`), so renaming the skill updates it.
- It is switched on like a prebuilt agent: by the checkbox when a skill is added, on the By skill dashboard, or under Agent Builder.
- Look agents up with `findAgentDefinition` or `userAgentDefinitions` (`lib/definitions.ts`), not the registry alone, or coaches are missed.
- Name, focus, style and goal check-ins are in `lib/coach-settings.ts` (tested by `coach-settings.test.ts`). `components/coach/coach-dialog.tsx` creates and edits. The goal itself is the skill profile's `goal`.
- Progress is an estimate, by the learner or the coach (with approval). A changed goal starts again.
- Its tools stay on its own skill whichever skill is active. Removing it keeps memory and chats. Deleting the skill hides the coach and its chats; the files stay on disk.

## Memory, profile, and dashboard

- Markdown files per user (`lib/memory-store.ts`): a folder per agent (`MEMORY.md` plus `topics/`), a shared `profile.md`, and a shared noticeboard (`dashboard.md` and `notes.md`). The user can edit shared files by hand or with AI (a reviewed diff). Every write goes through `changeFile`, which logs it so it can be undone.
- Rules (paths, exact-text edits, limits, dashboard format, switches) are pure, in `lib/memory-text.ts` (tested by `memory-text.test.ts`).
- Built-in agents allow all three; saved agents only what the admin allows. Each user switches them per agent. Personal and remote agents have none.
- Tools (`lib/memory-tools.ts`) run without approval and get the username when the runtime is built. An agent that uses them has one runtime per user.
- The old working memory is copied into `MEMORY.md` on first use and left in place. Sub-agents' old memory is not copied.
- Pages: `/agent-builder/memory`, `/profile`, `/dashboard`.

## Personal agents

- A user's own instructions and model settings, with no tools (`lib/personal-model.ts`, `lib/personal-store.ts`). Only their owner can see or run them, so any signed-in user may create them.
- Ids start with `my-`. They are never traced, and neither is the built-in Assistant (`untraced`), because administrators can read traces.
- They replaced chat personas. `lib/personal-import.ts` brings old personas and their chats over once, and never changes the old files.

## Canvas

- A Markdown document beside the chat, one per conversation, with versions (`lib/canvas-store.ts`). The user edits it in `components/chat/canvas-panel.tsx`, the agent with `canvas_*` tools.
- The agent's setting (`canvasEnabled`, or `canvas` on a prebuilt one) is only the default. Each chat switches it on or off, kept in thread metadata. Remote agents have none.
- The tools and the canvas text are added per run (`canvasRunOptions` in `lib/canvas-tools.ts`), so an agent with the canvas off never sees them. Sub-agents don't get them.
- Short documents are sent whole. Longer ones send an outline, and the agent searches or reads. Old copies are trimmed from what the model is sent.
- `canvas_write` and user saves name the version they started from, so neither silently overwrites the other. Rules are in `lib/canvas-text.ts` (tested by `canvas-text.test.ts`).
- The `builtin-writer` agent replaced the Flexible Writer tool.

## Custom cards

- A saved agent's owner can define up to eight cards as tool definitions: `name`, `description`, and `parameters` (JSON Schema). Rules are in `lib/custom-cards.ts` (tested by `custom-cards.test.ts`).
- Each becomes a `card__<name>` tool added per run (`lib/run-options.ts`). Mastra checks the arguments against the schema. Running it only returns `{ shown: true }`.
- The form also takes a list of definitions, bare JSON Schema files (several at once), or a description that AI turns into definitions (`actions/card-writer-actions.ts`).
- `withCardGuide` keeps a `## Card guide` section in the instructions that matches the definitions. Edits inside that section are replaced on the next update.
- Cards are read from the saved tool calls, so they need no store of their own. `components/chat/cards-panel.tsx` draws them from the shape of the data.
- Not available to remote agents, sub-agents, personal agents or the draft test panel.

## Chat features a prebuilt agent can turn on

Set these on its definition (`prebuilt/types.ts`). Saved agents don't have them yet.

- `settings`: fields the user fills in per chat, sent to the model as a system message.
- `followUps`: one-tap requests under the latest reply.
- `keyConcepts`: after each reply, one more model call lists the concepts (`lib/key-concepts.ts`).
- `alwaysOn` is not a field: add the id to `ALWAYS_ON_IDS`.
- Cards: add `cardTools(...)` to the tools. A card is a display tool whose input the chat draws (`lib/cards.ts`, `components/chat/cards/`). To add one, give it a schema there and a component.

The Tutor (id `builtin-explainer`) replaced Tutor Chat. `lib/tutor-import.ts` turns old sessions in `DATA_DIR/tutor/` into its conversations once, and never changes those files.

The Explain app (`/learning/explainer`) was removed and replaced by prebuilt agents in `prebuilt/agents/learning/explain.ts`:
- Explainer (`builtin-explain`) and Feynman (`builtin-feynman`) answer in chat with cards (`show_table`, `show_steps`).
- Socratic (`builtin-socratic`) and Conceptual Bridge (`builtin-bridge`) keep their work in the canvas beside the chat.
Old `/learning/explainer` and `/learning/conceptual-bridge` links redirect to these agents (`next.config.ts`). Saved explainer conversations are no longer listed in My Sessions or imported into Knowledge Map. Their data stays on disk.

## Rules to keep

- The preview route never runs tools or sub-agents. Running them from a draft would skip the approval rules of a saved agent.
- The preview stores nothing: no thread, memory, or trace.
- Any signed-in user may preview a personal draft (`kind: "personal"`): their own chat model, instructions only, rate limited.
- Stored keys and tool tokens never reach the browser. Duplicate copies them on the server.
- Agents are shared, so creating, editing, deleting, testing them, and tool discovery need an administrator (`lib/admin.ts`). Check it in the action or route, not only in the page.
- Chat compression changes only what the model is sent. Saved messages are never edited or deleted. The rules are in `lib/compression.ts` (tested by `compression.test.ts`), and `lib/compression-processor.ts` applies them.
- Skills and saved prompts are copied into an agent. Later Studio edits do not change the agent.

## Changes, December 2026

New features:

- Test a draft before saving it.
- Create and edit on a full page (`/agent-builder/setup/new`, `/agent-builder/setup/[agentId]`) in place of the dialog.
- Markdown preview for instructions, prompts, and skills, with a word count.
- Insert a saved prompt into instructions, and copy a Skill Studio skill into an agent.
- "Use in a new agent" on a saved prompt or skill.
- Duplicate an agent.
- A "Blank outline" instruction template.
- Warning before unsaved edits are lost (not for browser back).
- "Edit agent" in the chat menu, for administrators.

Redesign:

- Sidebar grouped into Build, Use, and Admin. Admin links show only to administrators.
- "Agent Setup" is now "My agents" and "A2A Agents" is now "Remote agents".
- The agent list is one card grid. The table view was removed. Search appears from six agents.
- An empty list explains the three steps and offers templates.

Forms and feedback:

- Errors show next to the field or the save button, not only in a toast.
- Studio and remote agent deletes use the two-tap button.
- Memory saves only when the text changed, and a load failure stays on screen.
- Chat and test errors show the message, not raw JSON.

Fixes:

- Chat replies render as one document. The automatic card layout could collapse parts of a reply.
- Adding or removing a remote agent now refreshes `/chat/agents`.
