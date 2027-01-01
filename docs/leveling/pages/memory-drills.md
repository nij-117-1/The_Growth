# Memory drills
Status: proposed merge G25
Address: `/remember/memory`

## Purpose
A person opens it to train memory itself with short drills made by code.

## What is inside
Tabs if merged. Home page plus the palace.
- Drills (`/remember/memory`): one suggested drill, then cards for words, numbers, names, shopping list and palace, levels 1 to 10. One drill runs at `/remember/memory/[exercise]`: study, hide, type. Level up at 80%, down under 50%.
- Memory palace (`/remember/memory/palace`): save routes, place items, walk and recall. Keeps the palaces and the last walk.

## Design
Phone: one column, big inputs. Desktop: result panel above the marks.
```
[ Drills | Memory palace ]
Suggested: Numbers, level 4        [ Start ]
[ Words ] [ Numbers ] [ Names ] [ List ]
```
Blocks: Tabs page, Finish panel, Handoff.
Main button: start the suggested drill.
- Empty: "You have no palace yet", with a way to make one.
- Loading: name the step. Typed input stays.
- Error: "Your result is here, but it could not be recorded." with "Record again".
- Done: marks, then the Finish panel, with "Next drill" as the next step.

## Flow
Pick a drill, study, hide, recall, check, see the level and XP, take the next drill.

## Connections
- Comes from: `quest-board.md` (as a Growth quest when the skill's main area is Mind) and the menu.
- Goes to: the next drill. Nothing is passed. "My progress" follows `progress.md` (`/growth`).
- Reads: drill levels, palaces. Writes: level, last walk, log entry `gym:memory:<id>`, `measured`, area Mind.

## Skill and modes
None. The drills are made by code and shared across skills. XP counts for the active skill only when its main area is Mind. No subskill, no Practice/Test, no hints.

## If the merge is rejected
Memory Drills and Memory palace keep their pages and link to each other as today.

## Build
`../STEPS.md`: S02 (repeat cap), W06, S12. Guide: `../changes/remember-test.md`.

## Done when
- One round or walk gives one entry, and a repeated save does not count twice (today each call makes a new id).
- The level set before the round gives the difficulty.
- The panel shows honest XP.
- Levels match the history and old palaces open.

## Discussion points
- Map of levels 1 to 10 to the four difficulties: one map made in S04D (suggested, not decided). Other: a map in each app.
- Palace as a tab, or only a card on the home page. Proposal: a tab, as `../MERGE_MAP.md` says.

## Decisions
