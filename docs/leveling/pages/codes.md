# Codes
Status: proposed merge G09
Address: `/think/codes`, tabs with `?tool=` (tab ids not named yet)
## Purpose
To practise spotting, breaking and hiding messages.
## What is inside
Tabs.
- Codebreaker (`/think/codes`): decode a sealed message, level 1 to 3, with hints and an AI debrief.
- Signal Desk (`/think/codes/signals`): mark which texts hide a code.
- Steganography Lab (`/think/codes/stego`): hide text in text or a picture, and a Find drill of 8 items. Drill scores are kept per skill.
## Design
Blocks: Tabs page, Help buttons (Codebreaker), Finish panel (`../changes/DESIGN.md`).
```
Desktop                               Phone
[Codebreaker|Signals|Stego]           [tabs]
 message + worksheet | record         message
                                      worksheet
                                      history (closed)
```
- Main button: "Check answer" (Codebreaker), send the marked set (Signals), finish the drill (Stego).
- Empty: a start button and no record yet. Loading: the step is named, input stays.
- Error: what failed, what is safe, "Try again". Done: result, then Finish panel.
- Stego Find drill keeps the "weakest kind" tip as the next step.
## Flow
Open, pick a tab, get a case, set or drill, work, check, read the review, Finish panel, one next step.
## Connections
- Comes from: `think.md` (`/think`), `/practice`, quests and skill boards (`quest-board.md`), search and old addresses, which open the right tab.
- Goes to: the next open quest on `/dashboard`. No topic is passed; codes are made by the app.
- Reads: its own progress and records.
- Writes: activity log, proof `measured`, area `mind`: `gym:codes:<id>`, `gym:signals:<id>`, `gym:stego:<set id>`. Hiding a message writes no log entry.
## Skill and modes
- Skill switch and subskill: none. The content is not about a skill (suggested for Codebreaker, not decided).
- XP counts for a skill only when its main area is Mind. See `../GAME_RULES.md`.
- Practice/Test: none.
- Help: "Hint (fewer XP)", "Try again (fewer XP)", "Show the answer" in Codebreaker.
## If the merge is rejected
Three pages stay under their current addresses with their own names. Each still gets server-side scoring, the log entry and the Finish panel.
## Build
`../STEPS.md` W01, S12 for menu and addresses. Guide: `../changes/think.md`.
## Done when
- A clean solve gives the full bonus; a revealed case gives no bonus.
- A later solve can improve the recorded result (today only the first check counts).
- A marked set and a finished drill each give one entry; sending again adds nothing.
- Hints and marking are counted on the server.
- Old saved drill scores still open.
## Discussion points
- Skill switch for Codebreaker. Proposal: none (suggested, not decided). Other: use the skill as the message theme.
- Difficulty of the Stego drill. Proposal: Normal (guide). Other: add levels.
## Decisions
