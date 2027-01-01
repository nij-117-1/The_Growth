# Chart.js Generator
Status: stays as is
Address: `/general/charts`
## Purpose
Turn your numbers into a chart you can download or paste into a web page.
## What is inside
One page with saved sessions.
- Your data (a pasted table or lines), chart type, "Draw chart" in the browser without AI.
- Optional AI box: say what chart you want or what should change.
- Start from your own chart code. Examples to load.
- Keeps saved sessions, and up to 20 earlier versions.
## Design
Tool page (`../changes/DESIGN.md`). No shared game block. Theme tokens only, so the Quest look reaches it through them.
```
Desktop                    Phone
┌ data, type ─┬ chart ─┐   ┌ data, type ┐
│ AI change   │ code   │   │ chart      │
│ versions    │        │   │ code       │
└─────────────┴────────┘   └────────────┘
```
Main button: "Draw chart". "Start a new chart" is quiet.
- Empty: "No chart yet" with an example.
- Loading: the AI button shows it is working.
- Error: a data or code problem is said under the field.
- Done: the preview and code.
## Flow
Paste numbers, pick a type, draw, optionally ask the AI to change it, then download or copy.
## Connections
- Comes from: `/general` (the Tools area from S12, `../changes/tools.md`), search and the menu.
- Goes to: no other app page. The chart is downloaded or its code copied.
- Reads: its saved session. With the AI box, your data, description and chart code are sent to the AI.
- Writes: the session file for `tools.charts` and the version list. No activity log key, proof or XP. No time beat.
## Skill and modes
None. Tools are outside the game (K03 in `../MERGE_MAP.md`). No skill is sent to the AI, and there is no Practice/Test.
## Build
No page change. S12 may title `/general` "Tools" and update navigation (`../changes/tools.md`). S13 changes theme tokens only.
## Done when
- A chart draws without AI.
- A saved session reopens with its versions.
- No Finish panel, XP, rank, quest or switch appears.
- `/general/*` counts no time (S03).
## Discussion points
- A "Next step" link: proposal is none yet (suggested, not decided). Other option: none is needed, since the output leaves the app.
## Decisions
