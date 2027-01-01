# Think and Practice: change guide

- **Area:** the Think apps and the Practice hub. Routes: `/think` and the pages under it, `/practice`, and three old `/practice/...` addresses.

## Common changes

These apply to the training pages below. Each page lists only what differs. Paths are under `webui/src/`.

What the code does today:

- XP comes from the proof alone: `measured` 30, `session` 20, `self` 5 (`features/activity-log/lib/xp.ts`).
- Think drills, Maths, Maths Coach, Codebreaker, Signal Desk and Focus session write to the activity log through `recordSession` (`features/gym/progress/lib/store.ts`). Source `gym`, area `mind`.
- Puzzle, Riddle, Guess Game, Case File, Cross-Examine, Observation, Bias, Foresight, Simulator, Battleground and Steganography write nothing to the activity log.
- `logPractice` writes to the Mind Gym practice log. That is a different file and gives no XP.
- No page here reads `?topic=`, `?skill=` or `?sub=`.

Changes for every training page:

- Record once, in a server action, when work is finished. Keys that exist stay as they are. New keys are `practice:<app>:<round id>`, source `practice`, area `mind`.
- The server works out the result. The browser never sends XP or a log entry.
- Add difficulty, result and `judge` to the entry. An entry with no difficulty counts as Normal.
- Same app and label: full XP for 3 entries a day. Riddle, Puzzle and Guess Game share one limit of 3.
- Write a learning note with the log entry (`features/system/notes`).
- End with the **Finish panel** and one next step. Use the **Handoff** for `?topic=`, `?skill=` and `?sub=`.
- Send the **Time beat**, except where the app saves its own minutes.
- Apps with the **Skill switch**: opened from the menu means General; from a skill board, quest or Coach means Skill. The subskill is a theme here and moves no stage, unless `features/system/lib/loop.ts` says the app tests it.
- This guide gives no page here the **Practice/Test switch**. W01 and W02 add it only where `loop.ts` says so.
- AI-judged apps: the AI grades against fixed rules in a separate call, and the code turns the grade into XP. The person sees the reasons and that an AI judged. "Judge again" once.

Layout for every training page, unless said otherwise:

- Phone: one column. Skill switch and setup first, then the activity, then the Finish panel. Past rounds closed below.
- Desktop: activity in the main column, record and history in a side column. The Finish panel sits where the result is.
- Controls are at least 44px on phone and tablet (`app/(authenticated)/think/layout.tsx` already does this).

## /think — Think hub

- Today: Daily Mix panel, four drill cards with levels, and grouped links to other Think tools.
- Code: `app/(authenticated)/think/page.tsx`, `features/gym/think/components/ThinkHub.tsx`.
- Loop: none (a menu). Its drills are Practise.
- XP: none. Opening a page gives nothing.
- Skill: switch no, subskill no. Practice/Test no.
- Merge: none (K01 stays).
- Change:
  - [ ] Keep the page. Its links open in General mode (`ThinkHub.tsx`, the `EXTRAS` list in `page.tsx`).
  - [ ] Only if a merge is approved, point the links in `page.tsx` to the merged home with `?tool=`.
- Design: keep the current layout. Phone: Daily Mix first, then drills, then links. Desktop: as today.
- Step: S12 for link updates. No other step.
- Done when: every link on the page reaches its app in one step.

## /think/[drill] — Think drills

Covers `daily`, `pattern-logic`, `spatial`, `numbers` and `focus-memory`.

- Today: short question sets made by code, with levels 1 to 5 for each of four skills. A finished set is logged once.
- Code: `features/gym/think/components/Trainer.tsx`, `SessionResult.tsx`, `features/gym/think/actions.ts`, `lib/drills.ts`, `lib/progress.ts`.
- Loop: Practise.
- XP: today 30, proof `measured`, key `gym:think:<id>`, on set finish. Later: 20 plus a bonus by result and difficulty.
- Skill: switch no (made by code), subskill no. Practice/Test no. Counts for a skill only when its main area is Mind.
- Merge: none.
- Change:
  - [ ] Add difficulty to the entry in `finishDrillAction`, mapped from the drill level.
  - [ ] Score on the server. Today the action trusts the `correct` count sent by the browser.
  - [ ] Replace the ending in `SessionResult.tsx` with the Finish panel. Keep the answer review.
- Design: Finish panel under the score. Phone: question and answers fill the screen. Desktop: one narrow column.
- Step: no step yet. No card owns `features/gym/think`.
- Done when: a finished set adds one entry, shows the panel, and gives one next step.

## /think/puzzle — Puzzle

- Today: AI puzzle with type, domain, difficulty and topic. Hints, AI check of the answer, reveal. The solution is sealed on the server. Nothing is logged.
- Code: `features/practice/puzzle/` (`actions/index.ts`, `components/pages/PuzzlePage.tsx`, `results/PuzzleResult.tsx`, `lib/progress.ts`).
- Loop: Practise.
- XP: today none. Later: proof `measured`, key `practice:puzzle:<round id>`. Difficulty novice 1, intermediate 2, expert 3, genius 4.
- Skill: switch yes (theme only), subskill yes (theme). Practice/Test no. Counts for the active skill only when its main area is Mind.
- Merge: G08, choose first, home `/think/puzzle`, only if approved.
- Change:
  - [ ] Log once when solved or revealed, from `actions/index.ts`.
  - [ ] Count hints and tries on the server. Today the browser sends the previous hints.
  - [ ] Write the help buttons in `PuzzleResult.tsx`: "Hint (fewer XP)", "Try again (fewer XP)", "Show the answer". Keep the answer hidden until asked.
  - [ ] Add the Skill switch in `PuzzlePage.tsx`. In Skill mode say that the game counts for Mind skills only.
  - [ ] Only if G08 is approved: remove the "Riddle" and "Wordplay" types for new puzzles (`lib/options.ts`). Saved ones still open.
- Design: Skill switch, Help buttons, Finish panel. Choose-first page only with G08. Common phone and desktop layout.
- Step: W01.
- Done when: one solved puzzle gives one entry, a hint lowers the bonus, and the 4th game of the day gives 0 XP with the reason.

## /think/riddle — Riddle

- Today: AI riddle with type, domain, difficulty and topic. Hints and AI check. The solution is sent to the browser. Opens the last riddle, or `?session=`. Nothing is logged.
- Code: `features/practice/riddle/` (`actions/index.ts`, `components/pages/RiddlePage.tsx`, `results/RiddleResult.tsx`).
- Loop: Practise.
- XP: today none. Later: proof `measured`, key `practice:riddle:<round id>`. Difficulty as for Puzzle.
- Skill: switch yes (theme only), subskill yes (theme). Practice/Test no. Main area rule for XP.
- Merge: G08, only if approved.
- Change:
  - [ ] Seal the solution on the server, as Puzzle does. Without this the result cannot be trusted.
  - [ ] Log once when solved or revealed. Count hints and tries on the server.
  - [ ] Add the Help buttons in `RiddleResult.tsx`.
  - [ ] Add the Skill switch and subskill choice. Keep the mode for the whole round.
  - [ ] Keep `?session=` working.
- Design: Skill switch, Help buttons, Finish panel. Common layout.
- Step: S04C (switch), S04D (subskill), W01 (the rest).
- Done when: the browser never gets the solution before reveal, and General mode sends no skill name to the AI.

## /think/guess-game — Guess Game

- Today: find a hidden word, film or other item with guesses, yes or no questions, hints and a coach. The answer and game state are held in the browser. Nothing is logged.
- Code: `features/practice/guess-game/` (`actions/index.ts`, `components/results/GuessGameBoard.tsx`, `lib/options.ts`).
- Loop: Practise.
- XP: today none. Later: proof `measured`, key `practice:guess:<game id>`. Difficulty easy 1, medium 2, hard 3, expert 4.
- Skill: switch yes (theme only), subskill yes (theme). Practice/Test no. Main area rule for XP.
- Merge: G08, only if approved.
- Change:
  - [ ] Seal the mystery item on the server and count guesses and hints there.
  - [ ] Log once when the game is won, lost or given up.
  - [ ] Label the hint button "Hint (fewer XP)". Guesses and yes or no questions are normal play, not extra tries (see open questions).
  - [ ] Add the Skill switch. Pass the skill as the vocabulary theme.
- Design: Skill switch, Help buttons, Finish panel. Phone: guess field stays in reach above the keyboard. Desktop: board with history beside it.
- Step: W01.
- Done when: a finished game gives one entry and the answer is not readable in the browser before the end.

## /think/codes — Codebreaker

- Today: decode a sealed message at level 1 to 3, with hints and an AI debrief. The first check of a case is logged.
- Code: `features/gym/codes/actions.ts`, `components/Codebreaker.tsx`, `lib/progress.ts`.
- Loop: Practise.
- XP: today 30, proof `measured`, key `gym:codes:<id>`, even when not solved. Later: bonus by level and result, less with hints.
- Skill: switch no (see open questions), subskill no. Practice/Test no. Main area rule for XP.
- Merge: G09, tabs, home `/think/codes`, only if approved.
- Change:
  - [ ] Add difficulty, result, hints and `shown` in `checkCaseAction`. Count hints on the server; today the browser sends the number.
  - [ ] Change the record so a later solve can improve the result. Today only the first check counts.
  - [ ] Add "Try again (fewer XP)" and "Show the answer", and the Finish panel in `Codebreaker.tsx`.
- Design: Help buttons, Finish panel. Tabs page only with G09. Phone: worksheet below the message.
- Step: W01.
- Done when: a clean solve gives full bonus and a revealed case gives no bonus.

## /think/codes/signals — Signal Desk

- Today: mark which of a set of texts hide a code. The server marks the set and logs it once.
- Code: `features/gym/codes/signal-actions.ts`, `components/SignalDesk.tsx`, `lib/signals.ts`.
- Loop: Practise.
- XP: today 30, proof `measured`, key `gym:signals:<id>`. Later: by level 1 to 3 and the share right.
- Skill: switch no, subskill no. Practice/Test no. Main area rule.
- Merge: G09, only if approved.
- Change:
  - [ ] Add difficulty and result in `markSetAction`.
  - [ ] Add the Finish panel after the review in `SignalDesk.tsx`.
- Design: Finish panel. Phone: one text per row. Desktop: list with the record beside it.
- Step: W01.
- Done when: one marked set gives one entry and sending it again adds nothing.

## /think/codes/stego — Steganography Lab

- Today: hide text in text or a picture, and a Find drill of 8 items made by code. Only drill scores are saved, per skill. Nothing goes to the activity log.
- Code: `features/gym/stego/components/StegoLab.tsx`, `FindDrill.tsx`, `actions/record.ts`.
- Loop: Practise.
- XP: today none. Later: Find drill only, proof `measured`, key `gym:stego:<set id>`, difficulty Normal. Hiding text gives none.
- Skill: switch no (made by code), subskill no. Practice/Test no. Main area rule.
- Merge: G09, only if approved.
- Change:
  - [ ] Log a finished set in `saveStegoSetAction`. Mark it on the server; today the browser sends the scores.
  - [ ] Add the Finish panel in `FindDrill.tsx`. Keep the "weakest kind" tip as the next step.
- Design: Finish panel. Common layout.
- Step: W01.
- Done when: a finished drill gives one entry and hiding a message gives none.

## /think/deduction — Case File

- Today: AI writes a case and a second AI call checks the key. The person judges claims and pins proof. Code grades. Nothing is logged.
- Code: `features/practice/deduction/` (`actions/index.ts`, `components/CaseFilePage.tsx`, `lib/grade.ts`).
- Loop: Practise.
- XP: today none. Later: proof `measured`, key `practice:deduction:<case id>`. Difficulty Easy 1, Medium 2, Hard 3. Result is the share of clean claims.
- Skill: switch yes, subskill yes (theme). Practice/Test no.
- Merge: G10, choose first, home `/think/deduction`, only if approved.
- Change:
  - [ ] Seal the answer key and grade on the server, then log. Today grading is in the browser.
  - [ ] Do not log the hand-written sample case.
  - [ ] Add the Skill switch in `CaseFilePage.tsx`. The skill colours the story; the theme list stays.
  - [ ] Finish panel; keep the habit tip.
- Design: Skill switch, Finish panel, Choose-first page with G10. Phone: scraps then claims. Desktop: scraps beside claims.
- Step: W02.
- Done when: a finished case gives one entry and the sample gives none.

## /think/cross-examine — Cross-Examine

- Today: two modes. Find the liar (question witnesses, accuse) and Be the liar (AI questions you). Nothing is logged.
- Code: `features/practice/cross-examine/` (`components/FindLiar.tsx`, `BeLiar.tsx`, `actions/`, `lib/liar.ts`, `lib/score.ts`).
- Loop: Practise.
- XP: today none. Later: proof `measured`, key `practice:cross-examine:<case id>`. Difficulty Easy 1, Medium 2, Hard 3. Cracked is good, right liar only is partly, wrong is tried. Be the liar: believed is good, else tried.
- Skill: switch yes, subskill yes (theme). Practice/Test no.
- Merge: G10, only if approved.
- Change:
  - [ ] Log from the server action that gives the verdict, in both modes. Code grades Find the liar; the AI judges Be the liar.
  - [ ] Add the Skill switch in `components/shared.tsx`.
  - [ ] Add the Finish panel to both modes.
- Design: Skill switch, Finish panel. Phone: the accuse tray stays at the bottom. Desktop: as today.
- Step: W02.
- Done when: each finished case gives one entry, in both modes.

## /think/observation-trainer — Observation

- Today: look at a picture, write what you saw. AI scores 1 to 10 and shows what was missed. There is also a coach chat. Nothing is logged.
- Code: `features/practice/observation-trainer/` (`actions/train.ts`, `coach.ts`, `components/pages/ObservationTrainerPage.tsx`, `results/`).
- Loop: Practise.
- XP: today none. Later: proof `measured`, key `practice:observation:<picture round id>`, AI judged, difficulty Normal. Coach chat alone gives 0.
- Skill: switch no (the picture sets the topic), subskill no. Practice/Test no.
- Merge: G10, only if approved.
- Change:
  - [ ] Log the first scored run for a picture. A re-score or second look uses the same key and keeps the better result.
  - [ ] Turn the assessment into the rule results of the judge, and show the reasons.
  - [ ] Finish panel in `results/ObservationTrainerResult.tsx`.
- Design: Finish panel. Phone: picture above notes. Desktop: picture beside notes.
- Step: W02.
- Done when: one picture gives one entry, however many re-scores.

## /think/foresight-trainer — Foresight

- Today: a scenario of scenes. Decide, explain, get AI feedback and a report. Finished scenarios are kept as history. Nothing is logged.
- Code: `features/practice/foresight-trainer/` (`actions/index.ts`, `components/pages/ForesightTrainerPage.tsx`, `results/ForesightReport.tsx`, `lib/progress.ts`).
- Loop: Practise.
- XP: today none. Later: proof `measured`, key `practice:foresight:<scenario id>`, AI judged. Difficulty beginner 1, intermediate 2, advanced 3.
- Skill: switch yes, subskill yes (theme). Practice/Test no.
- Merge: G11, tabs, home `/think/foresight-trainer`, only if approved.
- Change:
  - [ ] Log once when the last scene is answered, not when the report arrives.
  - [ ] Use the existing five scores as the judge rules. The self-ticked "what I foresaw" never affects XP.
  - [ ] Skill switch in `components/SetupForm.tsx`; Finish panel under the report.
- Design: Skill switch, Finish panel, Tabs page with G11. Phone: one scene at a time. Desktop: scene rail beside the board.
- Step: W02.
- Done when: a finished scenario gives one entry even if the report fails.

## /think/bias — Bias Trainer

- Today: answer a scenario, see the bias, then say yourself whether it caught you. Rounds are saved per skill. Nothing goes to the activity log.
- Code: `features/practice/bias-inoculator/` (`actions/generate.ts`, `record.ts`, `components/pages/BiasInoculatorPage.tsx`).
- Loop: Practise.
- XP: today none. Later: proof `session`, 20, key `practice:bias:<round id>`, no difficulty, because the verdict is the person's own.
- Skill: switch yes, subskill yes (theme). Practice/Test no.
- Merge: G11, only if approved.
- Change:
  - [ ] Log in `saveBiasRoundAction` when a verdict is given. Skip the example rounds.
  - [ ] Add the Skill switch. Keep the interest field.
  - [ ] Finish panel; next step is the bias from `suggestNext`.
- Design: Skill switch, Finish panel. Common layout.
- Step: W02.
- Done when: one judged round gives one entry of 20 XP.

## /think/simulator — Virtual Simulator

- Today: build a simulator, run tasks at easy, medium or hard, type actions, check the goal, get a debrief. It needs an active skill. Nothing is logged.
- Code: `features/practice/simulator/` (`actions/index.ts`, `lib/engine.ts`, `lib/caller.ts`, `components/SimulatorPage.tsx`).
- Loop: Practise.
- XP: today none. Later: proof `measured`, key `practice:simulator:<run id>:<task number>`, AI judged. Difficulty easy 1, medium 2, hard 3.
- Skill: switch yes, subskill yes. Practice/Test no.
- Merge: G12, choose first, home `/think/simulator`, only if approved.
- Change:
  - [ ] Log in `checkGoal` when a goal is met. Asking for the solution first counts as "answer shown".
  - [ ] Count hints from the run, on the server.
  - [ ] Add the Skill switch. General mode needs a change in `lib/caller.ts` (see open questions).
  - [ ] Finish panel in `components/TaskPanel.tsx`; keep "next task".
- Design: Skill switch, Help buttons, Finish panel. Phone: task above the terminal. Desktop: task beside the terminal.
- Step: W02.
- Done when: each met goal gives one entry and checking again adds nothing.

## /think/battleground — Battleground

- Today: decide under pressure against an AI opponent. Every move is scored, then a review. Nothing is logged.
- Code: `features/practice/battleground/` (`actions/index.ts`, `lib/generate.ts`, `components/pages/BattlegroundPage.tsx`, `results/BattleOutcome.tsx`).
- Loop: Practise.
- XP: today none. Later: proof `measured`, key `practice:battleground:<battle id>`, AI judged, result from the average move score. Difficulty easy 1, medium 2, hard 3.
- Skill: switch yes, subskill yes (theme). Practice/Test no.
- Merge: G12, only if approved.
- Change:
  - [ ] Log once when the battle ends. Keep the scores on the server; today the browser holds the rounds.
  - [ ] Skill switch in `components/BattlegroundLobby.tsx`; Finish panel in `results/BattleOutcome.tsx`.
  - [ ] Next step: the drill from the review (`lib/report.ts`).
- Design: Skill switch, Finish panel. Phone: move box at the bottom. Desktop: board beside intel.
- Step: W02.
- Done when: one finished battle gives one entry.

## /think/maths — Maths track

- Today: starting check, topics with levels 1 to 3, missed ones come back. Code makes and marks questions. A finished round is logged.
- Code: `features/gym/maths/` (`actions.ts`, `components/MathsTrack.tsx`, `RoundSummary.tsx`).
- Loop: Practise.
- XP: today 30, proof `measured`, key `gym:maths:<id>`. Later: 20 plus bonus by level and share right.
- Skill: switch no (drills made by code), subskill no. Practice/Test no. Main area rule.
- Merge: G27, tabs, home `/think/maths`, only if approved.
- Change:
  - [ ] Add difficulty and result in `saveMathsRoundAction`. Decide the round difficulty from its questions.
  - [ ] Check answers on the server. Today the browser sends `correct`.
  - [ ] Hinted answers count half.
  - [ ] Finish panel in `RoundSummary.tsx`.
- Design: Finish panel, Tabs page with G27. Phone: number keyboard must not cover the question.
- Step: W01.
- Done when: a finished round gives one entry with a difficulty.

## /think/coach — Maths Coach

- Today: ask for a maths trick, the AI writes the lesson and rules, code makes questions. Train, test and smart test rounds are logged.
- Code: `features/gym/coach/` (`actions.ts`, `components/CoachApp.tsx`, `SummaryPanel.tsx`).
- Loop: Learn and Practise.
- XP: today 30, proof `measured`, key `gym:coach:<id>`. Saving a lesson gives none.
- Skill: switch no (questions made by code), subskill no. Practice/Test no new switch; its own "Test" mode stays. Main area rule.
- Merge: G27, only if approved.
- Change:
  - [ ] Add difficulty (lesson level 1 to 3) and result in `saveCoachRoundAction`.
  - [ ] Check answers on the server. Hinted answers count half; today they only do not move the level.
  - [ ] Finish panel in `SummaryPanel.tsx`.
- Design: Finish panel. Common layout.
- Step: W01.
- Done when: a finished round gives one entry and a saved lesson gives none.

## /think/focus-session — Focus session

- Today: one task, 10 to 45 minutes, count distractions, say how it went. Logged with minutes. Deleting removes the entry.
- Code: `features/gym/focus/actions.ts`, `components/FocusTimer.tsx`, `FocusWeek.tsx`, `app/(authenticated)/think/focus-session/page.tsx`.
- Loop: Practise.
- XP: 20, proof `session`, key `gym:focus:<id>`, flat. Keep it. Minutes are shown as time and never scored.
- Skill: switch no, subskill no. Practice/Test no. Main area rule. The page already says it is shared across skills.
- Merge: G07, choose first, home `/think/focus-session`, only if approved.
- Change:
  - [ ] Finish panel after saving in `FocusTimer.tsx`.
  - [ ] List it as an app that saves its own minutes, so it sends no Time beat (`features/time`).
  - [ ] Only if G07 is approved: one timer with modes Focus, Exercise, Rounds, Countdown, each keeping its save action.
- Design: Finish panel. Phone: timer first, past sessions below. Desktop: two columns as today.
- Step: W07. Time list: S03.
- Done when: time shows the minutes once and deleting a session removes its XP.

## /think/session — Daily brain session

- Today: three steps (due review, one memory exercise, one thinking set) and 14 days of history. It logs nothing itself.
- Code: `features/gym/daily-session/components/DailySession.tsx`, `lib/view.ts`. Today links here (`features/today/lib/today.ts`).
- Loop: none (a guide through other apps).
- XP: none. Each step is logged by its own app.
- Skill: switch no, subskill no. Practice/Test no.
- Merge: G01 (quest board), only if approved. The page then stays reachable from the quest and leaves the catalogue.
- Change:
  - [ ] S11 replaces it with the Expedition: learn, practise, prove on one topic.
  - [ ] Keep the address working, by redirect or by showing the Expedition.
  - [ ] Update the link in `features/today/lib/today.ts`.
- Design: Handoff, Finish panel at the end. Phone: the step trail in one column. Desktop: trail with history beside it.
- Step: S11.
- Done when: the old address opens something useful and one topic goes through three apps.

## /practice — Practice hub

- Today: a searchable list of practice tools in groups.
- Code: `app/(authenticated)/practice/page.tsx`, `features/practice/hub/PracticePicker.tsx`, `features/practice/lib/practice-sections.ts`.
- Loop: none (a menu).
- XP: none.
- Skill: switch no, subskill no. Practice/Test no.
- Merge: none.
- Change:
  - [ ] Make this the **Train** page: all training apps grouped Think, Communicate, Language, Create, Learn, Remember, Test.
  - [ ] Keep the search and "pick up again". Links open in General mode.
  - [ ] Merged groups show once, only if approved. Search still finds each activity by name.
- Design: Choose-first page style cards for groups only where approved. Phone: search on top, one column. Desktop: grouped columns.
- Step: S12.
- Done when: every training app is reachable from here and `category-nav.test.ts` passes.

## /practice/speech-rehearsal — old address: redirects to `/communicate/extempore`. No change.

## /practice/story-bank — old address: redirects to `/communicate/extempore`. No change.

## /practice/testing-portal — old address: redirects to `/test-yourself/mcq`. No change.

## Open questions

1. Think drills (`/think/[drill]`) have no step card. Add `features/gym/think` to W01?
2. Puzzle and Riddle: the rules say code judges puzzles, but today the AI decides if an answer is right. Keep the AI verdict and record `judge: ai`?
3. Case File is listed as AI-judged, but code grades it against a key. This guide uses code. Correct?
4. Bias Trainer is not in the judge list, and the verdict is the person's own. Is a flat 20 right?
5. Guess Game: do extra guesses count as "another try", or only hints? This guide counts hints only.
6. Skill switch for Codebreaker, Observation and Case File (fixed themes): the rules do not say. Confirm the choices above.
7. Simulator needs an active skill today. Should it allow General mode, or start in Skill mode with no switch?
8. Saved rounds (`ToolSessions`, bias record) are filed under the active skill. Where do General mode and `?skill=` rounds go?
9. Several apps need answers, scoring or hint counts moved to the server. W01 and W02 are only sized for logging. Accept the extra work?
10. Round difficulty when questions have mixed levels (drills, Maths, Coach smart test), and drill levels 1 to 5 against four stages: which mapping?
