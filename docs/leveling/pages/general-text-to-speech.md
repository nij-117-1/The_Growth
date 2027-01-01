# Text to Speech
Status: stays as is
Address: `/general/text-to-speech`
## Purpose
Listen instead of reading: paste text and hear it in your device's voice.
## What is inside
One page.
- Text box (up to 4000 characters), samples, voice and speed.
- Play, pause, resume, stop. Passages are highlighted; tap one to start there.
- "Recent": the last 30 readings (text and voice only), which can be cleared.
## Design
Tool page (`../changes/DESIGN.md`). No shared game block. Theme tokens only, so the Quest look reaches it through them.
```
Desktop                   Phone
┌ text ─────┬ Recent ┐    ┌ text           ┐
│ voice     │        │    │ voice, speed   │
│ passages  │        │    │ Recent         │
│ [Speak]   │        │    │ [Speak] sticky │
└───────────┴────────┘    └────────────────┘
```
Main button: speak.
- Empty: "Nothing typed yet" with samples.
- Loading: recent history is read from the server.
- Error: speech or history failure is said; the text stays. An unsupported browser is named.
- Done: the reading stops and the entry is in Recent.
## Flow
Paste text, choose voice and speed, play, follow along, reuse a recent one.
## Connections
- Comes from: `/general` (the Tools area from S12, `../changes/tools.md`), search and the menu. Also listed among productivity tools (`features/tools/lib/productivity-tools.ts`).
- Goes to: no other app page.
- Reads: the person's speech history and the device's voices.
- Writes: the recent list (30 at most). No audio is stored. No activity log key, proof or XP. No time beat.
## Skill and modes
None. Tools are outside the game (K03 in `../MERGE_MAP.md`). No skill is sent to the AI, and there is no Practice/Test.
## Build
No page change. S12 may title `/general` "Tools" and update navigation (`../changes/tools.md`). S13 changes theme tokens only.
## Done when
- Text is read aloud and appears in Recent.
- The 31st entry drops the oldest.
- No Finish panel, XP, rank, quest or switch appears.
- `/general/*` counts no time (S03).
## Discussion points
- A "Next step" link: proposal is none yet (suggested, not decided). Other option: none is needed.
## Decisions
