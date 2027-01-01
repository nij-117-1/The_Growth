# Detective
Status: proposed merge G10
Address: `/think/deduction`, choose first, with `?tool=` (tool ids not named yet)
## Purpose
To practise noticing, questioning and concluding.
## What is inside
Choose first: each activity keeps its own screen, history and name.
- Case File (`/think/deduction`): judge claims from cluttered evidence and pin proof. Keeps themes, the sample case and the habit tip.
- Cross-Examine (`/think/cross-examine`): two modes, Find the liar and Be the liar.
- Observation (`/think/observation-trainer`): look at a picture, write what you saw, get a score and what was missed. Keeps the coach chat.
## Design
Blocks: Choose-first page, Skill switch (not Observation), Finish panel (`../changes/DESIGN.md`).
```
Desktop                                  Phone
[Case File][Cross-Examine][Observation]  [three cards stacked]
Case:    scraps | claims                 scraps, then claims
Picture: picture | notes                 picture above notes
```
- Main button: send the verdict (Case File), accuse (Cross-Examine), send notes (Observation). On phone the accuse tray stays at the bottom.
- Empty: setup form. Loading: the step is named, input stays. Error: "Try again", nothing lost.
- Done: result, reasons where AI judged ("Judged by AI"), Finish panel.
## Flow
Open, pick a card, set up, work the case or picture, give the verdict or notes, read the review, Finish panel, next open quest.
## Connections
- Comes from: `think.md` (`/think`), `/practice`, quests and skill boards (`quest-board.md`), search and old addresses.
- Goes to: the next open quest on `/dashboard`. Carries `?topic=`, `?skill=`, `?sub=` from the link that opened it.
- Reads: skill and subskill in Skill mode. Saved cases and picture rounds.
- Writes: activity log, proof `measured`, area `mind`: `practice:deduction:<case id>`, `practice:cross-examine:<case id>`, `practice:observation:<picture round id>`. A learning note. The sample case and coach chat log nothing.
## Skill and modes
- Case File and Cross-Examine: skill switch and subskill as a theme; no stage moves.
- Observation: none, the picture sets the topic (suggested, not decided).
- Practice/Test: none. Hints: no new ones are added.
- Judging: code grades Case File and Find the liar; AI judges Be the liar and Observation. XP: `../GAME_RULES.md`.
## If the merge is rejected
Three pages stay at their addresses, each with server-side grading, one log entry and the Finish panel, linked from `/think` and `/practice`.
## Build
`../STEPS.md` W02, S12. Guide: `../changes/think.md`.
## Done when
- Each finished case gives one entry, in both Cross-Examine modes.
- The Case File key stays on the server; the sample gives no entry.
- One picture gives one entry, however many re-scores; the better result stays.
- `?tool=` opens the activity directly.
## Discussion points
- Merge at all? MERGE_DECISIONS marks it "Unsure": each is a full game. Proposal: one choose-first entry. Other: keep three.
- Case File is listed as AI-judged in the rules. Proposal: code grades it against the key (suggested, not decided). Other: AI judge.
## Decisions
