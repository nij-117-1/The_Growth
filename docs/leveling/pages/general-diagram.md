# Diagram Generator
Status: stays as is
Address: `/general/diagram`
## Purpose
Describe a process or system in words and get an editable diagram.
## What is inside
One page with saved sessions.
- Format: Mermaid or Draw.io.
- Fields: what to draw, optional context, optional existing code.
- Result: preview or Draw.io editor, the code, and a "What should change?" box.
- Keeps saved sessions, and up to 20 earlier versions.
## Design
Tool page (`../changes/DESIGN.md`). No shared game block. Theme tokens only, so the Quest look reaches it through them.
```
Desktop                       Phone
┌ form ──┬ diagram ───────┐   ┌ form ─────┐
│        │ what to change │   │ diagram   │
│        │ code, versions │   │ change    │
└────────┴────────────────┘   └───────────┘
```
Main button: generate. The page opens on the last diagram.
- Empty: a sample of diagram code and examples.
- Loading: the generate button shows it is working. The form stays.
- Error: the message. The typed change is kept for a retry.
- Done: the diagram, which can be edited or changed again.
## Flow
Describe it, generate, change it in one sentence at a time, restore a version if needed.
## Connections
- Comes from: `/general` (the Tools area from S12, `../changes/tools.md`), search and the menu. `/chat` and `/agent-builder` do not feed it today.
- Goes to: no other page. Code can be copied out.
- Reads: its saved session, and the AI model you set. The description and code are sent to the AI.
- Writes: the session file for `tools.diagram` and the version list in that session. No activity log key, proof or XP. No time beat.
## Skill and modes
None. Tools are outside the game (K03 in `../MERGE_MAP.md`). No skill is sent to the AI, and there is no Practice/Test.
## Build
No page change. S12 may title `/general` "Tools" and update navigation (`../changes/tools.md`). S13 changes theme tokens only.
## Done when
- Both formats generate and can be edited.
- A session reopens with its last diagram and versions.
- No Finish panel, XP, rank, quest or switch appears.
- `/general/*` counts no time (S03).
## Discussion points
- A "Next step" link: proposal is none yet (suggested, not decided). Other option: open the Mermaid code in the Markdown Viewer (`general-markdown-viewer.md`).
## Decisions
