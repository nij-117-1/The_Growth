# Agent specs

One file per agent or merge group, as it should be when finished. `../../MERGE_DECISIONS.md` decides merges; no agent group is approved yet. Chat itself is in `../agents-and-chat.md`.

## Current prebuilt agents (26)
- `builtin-assistant`: `assistant.md`
- `builtin-explainer`: `a01-tutor.md`
- `builtin-socratic`: `a01-tutor.md`
- `builtin-bridge`: `a01-tutor.md`
- `builtin-skill-coach`: `a02-coach.md`
- `builtin-study-planner`: `a02-coach.md`
- `builtin-topic-scout`: `a02-coach.md`
- `builtin-project-mentor`: `a02-coach.md`
- `builtin-growth-coach`: `a02-coach.md`
- `builtin-memory-coach`: `a03-memory-and-quiz.md`
- `builtin-quiz-master`: `a03-memory-and-quiz.md`
- `builtin-sparring-partner`: `a04-practice-partner.md`
- `builtin-interview-coach`: `a04-practice-partner.md`
- `builtin-language-tutor`: `a05-language.md`
- `builtin-language-helper`: `a05-language.md`
- `builtin-language-explorer`: `a05-language.md`
- `builtin-task-manager`: `a06-organiser.md`
- `builtin-habit-coach`: `a06-organiser.md`
- `builtin-notes-assistant`: `a06-organiser.md`
- `builtin-researcher`: `a07-researcher.md`
- `builtin-reading-companion`: `a07-researcher.md`
- `builtin-writer`: `a08-writer.md`
- `builtin-social-posts`: `a08-writer.md`
- `builtin-creative-assets`: `a08-writer.md`
- `builtin-prompt-engineer`: `a08-writer.md`
- `builtin-mindset-coach`: `mindset-coach.md`

## Replaced (read-only, not counted)
- `builtin-explain`, `builtin-feynman`: `a01-tutor.md`
- `builtin-writing-assistant`: `a08-writer.md`
- `builtin-story-time`: `a05-language.md`

## Not counted
- `builtin-coach-<skillId>` (one per skill): `skill-coach.md`
- Own `my-...`, shared and remote agents: `custom-shared-remote.md`
- `room-starter-facilitator`, `room-starter-sceptic`, `room-starter-optimist`, `room-starter-teacher`: `chat-room-agents.md`

## Count check
The code in `webui/src/features/agent-builder/prebuilt` defines 30 prebuilt agents. `REPLACED_AGENTS` holds 4, so 26 are current. This matches `../../MERGE_DECISIONS.md`. Groups A01 to A08 hold 24; Assistant and Mindset Coach make 26. All approved would give 10.
`skill-workspace/lib/agents.ts` lists own, prebuilt, shared and remote agents, and no coaches. It does not itself filter replaced agents; `enabledPrebuiltIds` keeps them off.
`chat-rooms/lib/room-agents.ts` adds 4 starter personas, which are outside the 26.
