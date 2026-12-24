# Agent Builder

An agent is an AI assistant set up once for a job: tell it what to do, test it, then use it in Chat.

## Where things are

- `components/agents-manager.tsx`: the "My agents" list.
- `components/editor/agent-editor.tsx`: the create and edit page. `components/editor/test-panel.tsx`: the test beside it.
- `components/markdown-editor.tsx`: the Write and Preview box for instructions, prompts, and skills.
- `app/api/agent-builder/preview/route.ts`: runs an unsaved draft.
- `lib/model-fields.ts` and `lib/parse-skills.ts`: shared by the save action and the preview route.

## Rules to keep

- The preview route never runs tools or sub-agents. Running them from a draft would skip the approval rules of a saved agent.
- The preview stores nothing: no thread, memory, or trace.
- Stored keys and tool tokens never reach the browser. Duplicate copies them on the server.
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
