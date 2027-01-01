# A01 Tutor
Status: proposed merge A01 (Good; not approved)
## Purpose
Understand a topic: be taught, be questioned, or connect two ideas.
## Agents inside
- Tutor (`builtin-explainer`): teaches over many turns, explains simply, by questions or by analogy, quizzes with cards. Always on.
- Socratic (`builtin-socratic`): leads with one question at a time, never gives the answer, keeps "What you have worked out" in the canvas.
- Conceptual Bridge (`builtin-bridge`): writes a five-part analogy between two concepts, in the canvas.
- Merged: one agent with id `builtin-explainer` and a teaching-style choice (Explain, Socratic, Bridge) (suggested, not decided).
- Replaced and read-only, both pointing to Tutor: Explainer (`builtin-explain`), Feynman (`builtin-feynman`).
## Tools
- Tutor cards `show_quiz`, `show_table`, `show_steps`: display only, no approval, not logged.
- Tutor `reading_list_documents`, `reading_search`, `reading_read_pages`, `reading_list_marks`: read, no approval, not logged.
- Tutor `study_roadmaps_list`, `study_roadmap_get`, `memory_sets_due`, `memory_set_get`: read, no approval, not logged.
- Socratic and Bridge have no app tools. With the canvas on: `canvas_read`, `canvas_search` (read), `canvas_edit`, `canvas_write` (write, no approval, versioned), not logged. The canvas can be switched on in any chat.
Every prebuilt agent also gets, by the person's switches: memory tools `md_read` (read), `md_edit`, `md_add` (write, no approval), `memory_search` (read, memory on), `dashboard_post`, `dashboard_resolve` (write, no approval, dashboard on). Memory starts on for Tutor and Socratic, off for Bridge; profile and dashboard start on. Memory changes show in the chat and can be undone. None logs to the activity log.
## Connections
- Comes from: the agent list in Chat (`/chat/agents?agent=<id>`) and `/agent-builder/prebuilt`.
- Also opened from `/chat/tutor`, Tutor links in My Path (`path/today`), and starter packs (coding, knowledge, general).
- Settings sent with each message: Tutor topic, level, audience, background; Socratic topic and material; Bridge concept A and B.
- Links to: tool results can link to app pages; Tutor points to Study Planner or Memory Coach for changes.
- Reads: PDFs and marks, roadmaps, memory sets, master subject. Writes: chats, memory, canvas.
## XP and log
Talking gives no XP. Opening the agent gives no XP. None of these agents has an ended exercise in `../../GAME_RULES.md`, so no XP here. A quiz card in chat logs nothing; scored tests live in `../test.md`.
## Skill and subskill
No switch and no Practice/Test: Chat follows the active skill. Chats and memory are kept per skill. No subskill is passed today. Tutor and Socratic add the active master subject to their instructions.
## Design
A teaching-style control in the chat settings or start screen (suggested, not decided). The canvas opens for Socratic and Bridge styles.
## If the merge is rejected
Three agents stay listed as today. Nothing else changes.
## Build
S12A, only if approved (follow `../../../../AGENT_DESIGN_STANDARD.md`). S12 for moved links. No logging work in S01A.
## Done when
- Old Socratic and Bridge chats open, memory is kept, old `?agent=` links reach Tutor.
- Every tool, setting, follow-up and canvas behaviour is still available.
- `REPLACED_AGENTS` holds `builtin-socratic` and `builtin-bridge`.
## Discussion points
- Styles: proposal is a picker in one agent. Other option: Tutor only follows what is asked (it already offers Socratic and analogy).
- Memory: Bridge has memory off; merged Tutor has it on. Other option: off in Bridge style.
## Decisions
