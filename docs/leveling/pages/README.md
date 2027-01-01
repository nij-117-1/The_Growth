# Page specs

One file per page as it should be when the work is finished, after merging. Teams read these, discuss them and follow them. `INDEX.md` lists all files.

## How these fit with the other documents

- `../GAME_RULES.md` decides rules and numbers. `../STEPS.md` decides order and ownership. They win.
- `pages/` (here) says what each finished page is: design, parts, connections.
- `../changes/` says how to get from today's code to there. `../changes/DESIGN.md` holds the shared look and blocks. Link to them, do not copy them.
- `../changes/OPEN_QUESTIONS.md` holds suggested answers. Anything built on one is marked "(suggested, not decided)".
- `../MERGE_DECISIONS.md` decides merges. Until a group says `yes`, its page is **proposed**.

## File format

No tables. Short plain sentences. 40 to 120 lines. Do not copy rules; name them and link.

```
# <Page name>
Status: proposed merge G.. / stays as is / new page
Address: the final address
## Purpose
One or two lines: why a person opens it.
## What is inside
Each sub-app or tab: its name, old address, what it does, what it keeps. Say "choose first" or "tabs".
## Design
Layout on phone and on desktop (a small ASCII sketch), the shared blocks used (names from ../changes/README.md),
main button, and the empty, loading, error and done states.
## Flow
The steps from opening it to finishing, then the next step offered.
## Connections
- Comes from: which pages lead here, and what they pass along.
- Goes to: which pages it leads to, and what it passes.
- Reads: shared data it uses. Writes: what it saves and logs (key, proof, XP).
## Skill and modes
Skill and subskill switch, Practice/Test, hints. Say "none" and why if not used.
## If the merge is rejected
What each app keeps as its own page, and how they still connect. Only for proposed merges.
## Build
Steps in ../STEPS.md and the guide in ../changes/. Write "no step yet" if none.
## Done when
A short checklist a team can verify.
## Discussion points
Choices a team could reasonably argue about, each with the current proposal and the other option.
## Decisions
Empty. Teams add: date, decision, reason.
```
