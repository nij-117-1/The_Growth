# Riddles & Puzzles
Status: proposed merge G08
Address: `/think/puzzle`, choose first, with `?tool=` to open one game (tool ids not named yet)
## Purpose
To play something for the mind.
## What is inside
Choose first: one card per game. Each keeps its own screen, settings, history and name.
- Riddle (`/think/riddle`): words with a hidden meaning, find the trick. Keeps hints, AI check, last riddle and `?session=`.
- Puzzle (`/think/puzzle`): rules and clues, worked out step by step. Keeps type, domain, difficulty, topic, hints, reveal.
- Guess Game (`/think/guess-game`): find a hidden word, film or person. Keeps guesses, yes or no questions, hints, coach.
With the merge, new games have no "Riddle" or "Wordplay" type in Puzzle; Riddles keeps both. Saved puzzles still open.
## Design
Blocks: Choose-first page, Skill switch, Help buttons, Finish panel (`../changes/README.md`, `../changes/DESIGN.md`).
```
Desktop                                   Phone
[Riddle] [Puzzle] [Guess Game]            [Riddle    ]
 Surprise me                              [Puzzle    ]
Inside: game (main) | history (side)      [Guess Game]
```
- Main button: on the choice page, none is preselected and the last one is marked "Last used". In a game, check the answer or make a guess.
- Empty: a new game form. Loading: the step is named, typed input stays.
- Error: what failed, what is safe, "Try again". A failed hint does not count.
- Done: Finish panel with XP, why, and one next step.
## Flow
Open, pick a card or "Surprise me", set up, play, use help if wanted, solve or reveal, Finish panel, next open quest.
## Connections
- Comes from: `think.md` (`/think`), `/practice`, quests and skill boards (`quest-board.md`, `/dashboard`), search and old addresses. A link with `?tool=` opens the game directly. Passes `?topic=`, `?skill=`, `?sub=`.
- Goes to: the next open quest on `/dashboard`, or back to the choice. Passes skill and subskill where a quest needs them.
- Reads: skill name, goal, level and subskill in Skill mode. Saved games.
- Writes: one activity log entry per finished game, keys `practice:riddle:<round id>`, `practice:puzzle:<round id>`, `practice:guess:<game id>`, proof `measured`, area `mind`. A learning note.
## Skill and modes
- Skill switch and subskill: yes, as a theme only. No stage moves.
- XP and caps: see "XP" and "Which skill gets the XP" in `../GAME_RULES.md`. The three games share one cap and count for a skill only when its main area is Mind. Never a trial or Proof quest.
- Practice/Test: no. Help buttons: yes, with their XP cost.
## If the merge is rejected
Three pages stay at their addresses, each with the same switch, help, Finish panel and next step. The shared cap still applies. Puzzle keeps its types as today.
## Build
`../STEPS.md` W01 (S04C and S04D for the Riddle switch and subskill), S12 for menu and redirects. Guide: `../changes/think.md`.
## Done when
- One finished game gives one entry; the 4th game of the day gives 0 XP with the reason.
- Riddle and Puzzle answers are not readable in the browser before the end; same for the Guess Game item.
- A hint lowers the bonus. General mode sends no skill name to the AI.
- `?tool=` and old addresses open the right game in one step.
## Discussion points
- Who judges Riddle and Puzzle answers? Proposal: keep the AI verdict, record `judge: ai` (suggested, not decided). Other: code judges, as the rules list Puzzles.
- Extra guesses in Guess Game. Proposal: only hints count as help (suggested, not decided). Other: guesses count as tries.
- Server-side answers and hint counts. Proposal: accept the work and resize W01 (suggested, not decided). Other: log only.
## Decisions
