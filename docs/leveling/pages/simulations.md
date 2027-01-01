# Simulations
Status: proposed merge G12
Address: `/think/simulator`, choose first, with `?tool=` (tool ids not named yet)
## Purpose
To practise scored scenarios before they happen for real.
## What is inside
Choose first: each keeps its own screen, history and name.
- Virtual Simulator (`/think/simulator`): build a simulator, run easy, medium or hard tasks, type actions, check the goal, get a debrief.
- Battleground (`/think/battleground`): decide under pressure against an AI opponent; every move is scored, then a review with a drill.
## Design
Blocks: Choose-first page, Skill switch, Help buttons (Simulator), Finish panel (`../changes/DESIGN.md`).
```
Desktop                             Phone
[Simulator] [Battleground]          [two cards stacked]
 task  | terminal                   task above terminal
 board | intel                      move box at the bottom
```
- Main button: check the goal (Simulator), make the move (Battleground).
- Empty: build a simulator, or the lobby. Loading: the step is named, input stays.
- Error: "Try again"; typed actions are kept. Done: Finish panel, "Judged by AI" with reasons.
## Flow
Open, pick a card, set up, act turn by turn, meet the goal or end the battle, debrief, Finish panel, next task or the review drill.
## Connections
- Comes from: `think.md` (`/think`), `/practice`, quests and skill boards (`quest-board.md`), search. Passes `?topic=`, `?skill=`, `?sub=`.
- Goes to: next simulator task; the drill named in the battle review; the next open quest on `/dashboard`.
- Reads: active or linked skill and subskill. Saved simulators and battles.
- Writes: `practice:simulator:<run id>:<task number>` when a goal is met, `practice:battleground:<battle id>` once at the end. Proof `measured`, area `mind`, AI judged. A learning note.
## Skill and modes
- Battleground: skill switch and subskill, as a theme.
- Simulator: skill and subskill, Skill mode only with no switch (suggested, not decided).
- Practice/Test: none.
- Help: Simulator hints lower XP; asking for the solution first counts as "answer shown". See `../GAME_RULES.md`.
## If the merge is rejected
Both keep their own pages, linked from `/think` and `/practice`, each with its log entry and Finish panel.
## Build
`../STEPS.md` W02, S12. Guide: `../changes/think.md`.
## Done when
- Each met goal gives one entry; checking again adds nothing.
- One finished battle gives one entry.
- Scores and hint counts are kept on the server.
- The person sees the reasons and can use "Judge again" once.
## Discussion points
- Simulator General mode. Proposal: none, Skill mode only (suggested, not decided). Other: allow General with a change in `lib/caller.ts`.
- Server-side battle scores. Proposal: accept the work in W02 (suggested, not decided). Other: log the browser result.
## Decisions
