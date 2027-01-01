# Markdown Viewer
Status: stays as is
Address: `/general/markdown-viewer`
## Purpose
Write or open Markdown and see it rendered at once.
## What is inside
One page.
- Editor and preview. A "Sections" list built from the headings.
- Open file, Download, Copy, Sample, Clear.
- Keeps the text in this browser only, separately for each signed-in person.
## Design
Tool page (`../changes/DESIGN.md`). No shared game block. Theme tokens only, so the Quest look reaches it through them.
```
Desktop                  Phone
┌ actions ────────────┐  ┌ [Editor|Preview]  ⋮ ┐
│ editor   │ preview  │  │ one of the two      │
└──────────┴──────────┘  └─────────────────────┘
```
No single main button; typing is the action.
- Empty: "Write your Markdown here…".
- Loading: the saved text is read from the browser after the page opens.
- Error: "Not saved" is shown when the browser cannot save.
- Done: "Saved in this browser". Replacing or clearing the text asks first.
## Flow
Write or open a file, check the preview, copy or download.
## Connections
- Comes from: `/general` (the Tools area from S12, `../changes/tools.md`), search and the menu. A file you downloaded from Vision (`general-vision.md`) can be opened here.
- Goes to: no other app page. The text is downloaded or copied.
- Reads: the browser's saved copy.
- Writes: the browser copy only. Nothing is sent to the server or the AI. No activity log key, proof or XP. No time beat.
## Skill and modes
None. Tools are outside the game (K03 in `../MERGE_MAP.md`). No skill is sent to the AI, and there is no Practice/Test.
## Build
No page change. S12 may title `/general` "Tools" and update navigation (`../changes/tools.md`). S13 changes theme tokens only.
## Done when
- The preview follows typing.
- The text is still there after a reload.
- No Finish panel, XP, rank, quest or switch appears.
- `/general/*` counts no time (S03).
## Discussion points
- Save documents on the server: proposal is no, as today. Other option: per-person server files.
- A "Next step" link: proposal is none yet (suggested, not decided). Other option: none is needed.
## Decisions
