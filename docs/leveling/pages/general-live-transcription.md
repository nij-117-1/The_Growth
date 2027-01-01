# Live Transcription
Status: stays as is
Address: `/general/live-transcription`
## Purpose
Record a lecture, meeting or your own thinking, read it as it arrives, then turn it into notes.
## What is inside
One page with a session list.
- Sessions: new, select, rename, delete. At most 200.
- Record and stop, with the live transcript.
- AI notes: summary, key points, action items, open questions.
- Keeps sessions with text and notes, one file per person.
## Design
Tool page (`../changes/DESIGN.md`). No shared game block. Theme tokens only, so the Quest look reaches it through them.
```
Desktop                       Phone
┌ sessions ┬ title [Record] ┐  ┌ [New] [Sessions ▾] ┐
│          │ transcript     │  │ title [Record]     │
│          │ notes          │  │ transcript, notes  │
└──────────┴────────────────┘  └────────────────────┘
```
Main button: Record, then Stop.
- Empty: "Start your first recording" with an example.
- Loading: a line asks to allow the microphone and shows transcription is running.
- Error: microphone or send errors are shown and can be dismissed. Unsent clips are listed.
- Not set up: a link to `/settings/ai`.
- Done: the transcript, and notes when asked.
## Flow
Record, stop, rename, make notes, reopen later.
## Connections
- Comes from: `/general` (the Tools area from S12, `../changes/tools.md`), search and the menu.
- Goes to: `/settings/ai` (no data passed) when transcription is not set up. Action items are not sent to Tasks.
- Reads: speech settings from `/settings/ai`, and saved sessions. Audio goes to your transcription endpoint.
- Writes: the session in the `live-transcription` store. It sends `masterSubject: null`, and that stays. No activity log key, proof or XP. No time beat.
## Skill and modes
None. Tools are outside the game (K03 in `../MERGE_MAP.md`). No skill is sent to the AI, and there is no Practice/Test.
## Build
No page change. S12 may title `/general` "Tools" and update navigation (`../changes/tools.md`). S13 changes theme tokens only.
## Done when
- A recording is transcribed and survives a reload.
- Notes can be made from a saved session.
- No Finish panel, XP, rank, quest or switch appears.
- `/general/*` counts no time (S03).
## Discussion points
- Action items to Tasks (`tasks.md`): proposal is no step yet (suggested, not decided). Other option: a button that creates tasks.
- XP for recording: proposal is none, because it is not practice. Other option: flat 20.
## Decisions
