# Agent Builder feature reference

Status: draft v0.1. This is the map of the Agent Builder: its pages, its features, where each one lives, and which kinds of agent can use it. It supports `AGENT_DESIGN_STANDARD.md`.

The developer source of truth is `webui/src/features/agent-builder/README.md`. Update that README when a rule changes, then update this map.

Scope: the Agent Builder under `/agent-builder` and the agent chat under `/chat`.

## 1. Pages

Grouped as in the sidebar (Build, Use, Admin).

Build:

- `/agent-builder/setup`: **My agents**. The list of saved and personal agents, with search from six agents.
- `/agent-builder/setup/new` and `/agent-builder/setup/[agentId]`: create and edit on a full page, with the test panel beside it.
- `/agent-builder/setup/build`: **Build with AI**. Turns an idea into cards, and one card can be rewritten on its own. `?mine=<id>` opens a personal agent, `?agent=<id>` a shared one.
- `/agent-builder/prebuilt`: **Prebuilt agents**. The ready-made agents, all on by default. Each card has switches, and settings for the model and prompt.
- `/agent-builder/prompts` and `/agent-builder/prompts/[itemId]`: **Prompt Studio**. Reusable instructions with version history.
- `/agent-builder/skills` and `/agent-builder/skills/[itemId]`: **Skill Studio**. Reusable skills (on-demand instruction files) that can be copied into an agent.
- `/agent-builder/a2a`: **Remote agents**. Other services' agents, added by their agent card.

Use:

- `/agent-builder/chat`: agent chat, with threads, branches, canvas, cards, and export.
- `/chat/agents`: the chat picker. It shows the switched-on prebuilt agents, coaches, saved agents, and personal agents.

Memory and profile:

- `/agent-builder/memory`: the user's memory files, per agent.
- `/agent-builder/profile`: the shared profile.
- `/agent-builder/dashboard`: **Agent noticeboard**, the shared dashboard and notes.

Admin (administrators only; each page checks the role again):

- `/agent-builder/admin-approvals`: approve or reject tool calls that need an administrator.
- `/agent-builder/traces` and `/agent-builder/traces/[traceId]`: agent runs, model calls, and tool calls.

## 2. Features by area

Each feature gives the file to start from. Paths are under `webui/src/features/agent-builder/` unless shown otherwise.

### Agent definition

- **Create, edit, duplicate, delete** saved agents: `actions/agent-actions.ts`, `lib/agent-store.ts`, `components/editor/agent-editor.tsx`. Administrators only.
- **Draft test panel:** `components/editor/test-panel.tsx`, route `app/api/agent-builder/preview/route.ts`. Runs an unsaved draft. Runs no tools, sub-agents, memory, or threads, and stores nothing.
- **Markdown editor** with Write and Preview and a word count: `components/markdown-editor.tsx`.
- **Instruction templates** (including "Blank outline"): `lib/instruction-templates.ts`.
- **Insert a saved prompt** into instructions, and copy a Studio skill into an agent: `actions/prompt-actions.ts`, `actions/skill-actions.ts`.
- **Start form** (questions asked before a new chat): `lib/start-form.ts`, `components/editor/start-form-field.tsx`.
- **Starters** (up to four example prompts): stored on the agent.
- **Model profile:** `lib/model-fields.ts`, `lib/model-choice.ts`, `lib/editor-data.ts`. A profile's fields are copied into the agent; the profile id is kept as a reference.
- **Warning before unsaved edits are lost:** in the editor. Does not cover browser back.

### Build with AI

- **Deck builder** (idea to cards): `components/deck/deck-builder.tsx`, `actions/deck-actions.ts`, `lib/deck-writer.ts`.
- **Card splitting:** each `## Heading` is one card. Text that matches no card stays as an extra card. `lib/persona-deck.ts`.
- **Prompt and card writers:** `actions/prompt-writer-actions.ts`, `actions/card-writer-actions.ts`, `lib/prompt-writer.ts`.

### Tools and connections

- **MCP servers** (Streamable HTTP): `lib/mcp-tools.ts`, `components/mcp-servers-field.tsx`. Each server's tools are listed for selection. Stored tokens never reach the browser.
- **Approval levels** for MCP tools: `user`, `admin`, or `both`. `lib/approval-policy.ts`, `actions/admin-approval-actions.ts`.
- **Write tools** use `writeTool`, so the user approves first. Prebuilt tools take the username from the session.
- **Remote agents (A2A):** `lib/a2a-client.ts`, `lib/a2a-agent-store.ts`, `lib/a2a-chat.ts`, `actions/a2a-agent-actions.ts`. The server calls remote agents, never the browser.
- **Sub-agents:** saved agents that the main agent can call. Loops are blocked by `subAgentsWouldLoop` in `lib/agent-store.ts`.

### Skills and coaches

- **Skill scope:** chats and memory are kept per skill (master subject). A user can turn an agent off for a skill. `lib/skill-scope.ts`, `lib/skill-scope-store.ts`, `actions/skill-scope-actions.ts`.
- **Skill coach** (one per skill, id `builtin-coach-<subjectId>`): `lib/coach-id.ts`, `prebuilt/agents/skill-coach.ts`, `lib/coach-settings.ts`, `components/coach/coach-dialog.tsx`, `actions/coach-actions.ts`. Its name, focus, style, and goal are set in its dialog. The goal is the skill's own goal field.
- **Agent skills** (on-demand instructions): stored on the agent as `skills`, copied from Skill Studio.
- **Lookup:** use `findAgentDefinition` or `userAgentDefinitions` (`lib/definitions.ts`), so coaches are found too.

### Memory, profile, and noticeboard

- **Memory files** per user, per agent (`MEMORY.md` and `topics/`): `lib/memory-store.ts`, `lib/memory-tools.ts`, `lib/memory-text.ts`, `components/memory/`.
- **Shared profile and noticeboard** (`profile.md`, `dashboard.md`, `notes.md`): same store. Users edit by hand or with AI (a reviewed diff).
- **Undo:** every write goes through `changeFile`, which logs it so it can be undone.
- **Switches:** memory, profile, and dashboard are switched per agent, by the user, where the agent allows them.

### Canvas

- A Markdown document beside the chat, one per conversation, with versions: `lib/canvas-store.ts`, `components/canvas-panel.tsx`, `components/canvas-bar.tsx`.
- Tools: `canvas_*` (`lib/canvas-tools.ts`). Rules for versions and trimming: `lib/canvas-text.ts`.
- The canvas is on or off per chat. The agent's setting is only the default.

### Custom cards

- Up to eight cards per saved agent, defined as tool definitions with a JSON Schema. `lib/custom-cards.ts`, `components/chat/cards/`, `components/editor/cards-field.tsx`.
- Each becomes a `card__<name>` tool. Running it only returns `{ shown: true }`.
- Built-in cards for prebuilt agents: `lib/cards.ts`, `cardTools(...)`, shown in chat by `components/chat/cards-panel.tsx`.

### Chat

- Threads, branches, export: `lib/chat-threads.ts`, `lib/chat-branches.ts`, `lib/chat-export.ts`, `components/chat/`.
- **Context compression:** only what the model is sent is trimmed. Saved messages are never changed. `lib/compression.ts`, `lib/compression-processor.ts`.
- **Follow-ups** (one-tap requests under the latest reply): prebuilt agents. `prebuilt/types.ts`.
- **Key concepts** (after each reply, one more model call): prebuilt agents. `lib/key-concepts.ts`.
- **Settings per chat** (fields sent to the model as a system message): prebuilt agents. `prebuilt/types.ts`.
- **Chat rooms:** saved agents can be marked eligible (`chatRoomEligible`). Rooms are not scoped by skill.
- **Talk-only agents** (`persona`): no tools, memory, skills, or sub-agents.

### Prebuilt agents

- Defined in `prebuilt/` (`types.ts` is the contract, `registry.ts` the list, one folder per area under `agents/`). Not stored in `agents.json`.
- Each user switches them, and can change the model and prompt for themselves (`lib/prebuilt-store.ts`). They are all on by default. Turned-off ids are stored in `off`.
- Always on: `builtin-assistant` and `builtin-explainer` (`ALWAYS_ON_IDS`).
- Categories: General, Learning, Productivity, Practice and language, Writing and prompts.

### Personal agents

- A user's own instructions and model settings, with no tools: `lib/personal-model.ts`, `lib/personal-store.ts`, `actions/personal-actions.ts`.
- Ids start with `my-`. Never traced. Only the owner can see or run them.
- Preview allowed for a personal draft, rate limited.
- `lib/personal-import.ts` brings old personas over once and never changes the old files.

### Traces and approvals

- Traces (agent runs, model calls, tool calls): `lib/tracing.ts`, `lib/trace-store.ts`, `components/traces/`. Sent to the OTLP trace server.
- Untraced: personal agents and the built-in Assistant (`untraced`).
- Approvals: `components/admin-approvals/`, `lib/approval-policy.ts`.

## 3. Support matrix by agent kind

Read across a row to see which kinds of agent can use a feature. "Not stated" means the code docs do not say; check the code before relying on it.

| Feature | Prebuilt | Skill coach | Saved | Personal | Remote |
|---|---|---|---|---|---|
| Name, description, starters | Yes | Built from the skill | Yes | Yes | From the agent card |
| Start form | Yes | Not stated | Yes | Not stated | Not stated |
| Settings per chat | Yes | Not stated | No (not yet) | Not stated | Not stated |
| Follow-ups | Yes | Not stated | No (not yet) | Not stated | Not stated |
| Key concepts | Yes | Not stated | No (not yet) | Not stated | Not stated |
| Memory | Yes, on by default, user switches | Yes, per skill | Only if the admin allows | No | No |
| Profile and noticeboard | Yes, user switches | Not stated | Only if the admin allows | No | No |
| Canvas | Yes, prebuilt flag | Not stated | Yes | Not stated | No |
| Custom cards | Built-in cards only | No | Yes (up to eight) | No | No |
| MCP tools with approval | No | No | Yes | No | No |
| Sub-agents | Not stated | No | Yes (acyclic) | No | No |
| Agent skills (on-demand) | Not stated | No | Yes | No | No |
| Skill scope (per-skill chats) | Yes | Own skill only | Yes | No | Not stated |
| Chat rooms | Not stated | Not stated | Yes, if marked eligible | No | Not stated |
| Traced | Yes, except the Assistant | Not stated | Yes | No | Not stated |
| Model choice | Own, or the chat page's model | Model only | Admin's profile, copied | Own settings | Remote service |

Notes:

- A skill coach takes a model only, because its prompt is built from the skill.
- A prebuilt agent with an edited prompt keeps the user's text. Later app changes to the default prompt do not reach that user until they reset it. Standing rules are still added.
- Saved agents: creating, editing, deleting, testing, and tool discovery need an administrator (`lib/admin.ts`).

## 4. Rules that cross features

These are the rules a change must keep. Full text is in the README.

- The preview route never runs tools or sub-agents, so a draft cannot skip the approval rules of a saved agent.
- Stored keys and tool tokens never reach the browser.
- Owner always comes from the session. Tools never take the username from the model.
- Saved messages are never edited or deleted. Compression only changes what the model is sent.
- Skills and prompts copied into an agent do not follow later edits in Studio.
- Coaches are not in the registry alone. Look them up with `findAgentDefinition` or `userAgentDefinitions`.
- Prebuilt ids are part of chat URLs and memory keys. Never change them once released.

## 5. Known gaps

- Saved agents do not yet have settings per chat, follow-ups, or key concepts. Prebuilt agents do.
- Custom cards are not available to remote agents, sub-agents, personal agents, or the draft test panel.
- Canvas and memory are not available to remote agents.
- Image upload in the Agent Builder is not confirmed in this checkout. The chat input has no attach control. The only file input in the Agent Builder is for card definitions (`.json`). Confirm where the feature lives before relying on it.
- Users who switched prebuilt agents off before the default-on change will see them on again. The old state could not record "off". This is not yet written in the README, and the owner has not decided whether to keep old choices.

## 6. Change log

- 2026-12-27: first draft. Pages, features by area, support matrix, cross-feature rules, and known gaps.
