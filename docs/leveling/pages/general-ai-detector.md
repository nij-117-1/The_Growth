# AI Detector
Status: stays as is
Address: `/general/ai-detector`
## Purpose
Estimate how AI-written a text reads, see why, and rewrite it in a natural voice.
## What is inside
One page in steps: check, rewrite, check again.
- Your text and optional context.
- Score with reasons and marked passages.
- Rewrite with tone and instructions; a second check compares the scores.
- Keeps the draft and results in this browser.
## Design
Tool page (`../changes/DESIGN.md`). No shared game block. Theme tokens only, so the Quest look reaches it through them.
```
Desktop                   Phone
┌ text ───┬ score ────┐   ┌ text, [Check] ┐
│ context │ marked    │   │ then score    │
│ [Check] │ rewrite   │   │ back to edit  │
└─────────┴───────────┘   └───────────────┘
```
Main button: "Check text". The page says the score is an estimate, never proof of who wrote it.
- Empty: a hint that 80 words or more give a steadier estimate.
- Loading: "Checking your text…", with stop.
- Error: "The check did not finish. Your text is kept, so try again."
- Done: score, reasons and the rewrite step. Changed text is noted, with "Restore checked text".
## Flow
Paste, check, read why, rewrite, see the new score. "Start over" clears it after a confirm.
## Connections
- Comes from: `/general` (the Tools area from S12, `../changes/tools.md`), search and the menu.
- Goes to: no other app page.
- Reads: the browser draft and the AI model. The text is sent to the AI on Check.
- Writes: the draft in this browser. No activity log key, proof or XP. No time beat.
## Skill and modes
None. Tools are outside the game (K03 in `../MERGE_MAP.md`). No skill is sent to the AI, and there is no Practice/Test.
## Build
No page change. S12 may title `/general` "Tools" and update navigation (`../changes/tools.md`). S13 changes theme tokens only.
## Done when
- A text gets a score with reasons and can be rewritten.
- The draft is still there after a reload.
- No Finish panel, XP, rank, quest or switch appears.
- `/general/*` counts no time (S03).
## Discussion points
- Show the rewrite feature: proposal is keep it as today. Other option: detection only, if the owner dislikes it.
- A "Next step" link: proposal is none yet (suggested, not decided). Other option: none is needed.
## Decisions
