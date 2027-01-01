# /linguistic/roleplay
Status: stays as is
Address: `/linguistic/roleplay`
## Purpose
A person opens it to hold a conversation in the language with a character.
## What is inside
One page, Roleplay Chat, with saved sessions.
- Chat with a coach note on each line.
- Scene settings: ready scenes, generated scenes, personas, level.
- Saved characters are managed at `/linguistic/roleplay/roles`, which does not change.
## Design
See `../changes/DESIGN.md`.
```
Desktop                                Phone
┌ chat ───────────────┬ scene ─────┐   full-height chat
│ [Finish conversation]│ Skill      │   [Finish] in header
│ messages, composer  │ settings   │   scene in a sheet
│ Finish panel        │            │   Finish panel in a sheet
└─────────────────────┴────────────┘
```
- Shared blocks: Skill switch, Finish panel, Handoff.
- Main button: send while chatting, then "Finish conversation".
- Empty: "You speak first", with example scenes.
- Loading: "Writing the scene", "Judging your answer".
- Error: the unsent line goes back in the box. If judging fails the chat is kept.
- Done: reasons per rule, "Judged by AI", "Judge again" once.
## Flow
Pick a scene, chat, press "Finish conversation" (needs one line from the person), read the judgement. Next step: the same scene harder.
## Connections
- Comes from: the hub `/linguistic`; `linguistic-today.md` and `everyday-language.md` with `?place=`; the roles page with `?persona=`; `quest-board.md` or Coach with `?skill=` and `?sub=`.
- Goes to: itself, harder. Back to the quest board.
- `?topic=` is a hint for the scene. A linked place never replaces a running chat; it is offered.
- Reads: language pair, level, goal, sessions, personas; in Skill mode the skill and subskill.
- Writes: `measured`, judged by a separate AI call, key `linguistic:roleplay:<scene seed>:<day>`, area `language`. Learning note. Time beats.
## Skill and modes
Skill switch and subskill: yes. They shape a new scene, not a running chat, and are a theme. No Practice/Test: a chat cannot be timed well. The per-line fluency score does not decide XP. See "When the AI decides" in `../GAME_RULES.md`.
## Build
S04A first, then card W04 in `../STEPS.md`. Guide: `../changes/linguistic.md`, section Roleplay Chat.
## Done when
- Talking alone gives 0 XP.
- Finishing gives one entry, and a second finish of the same scene adds none.
- `?place=` and `?persona=` still work.
- If the judge is not available, the person gets the work XP and the bonus follows.
## Discussion points
- Phone result. Current: a sheet, composer usable until then. Other: inside the chat.
- The fixed judge rules (3 to 5) are not written yet. The W04 builder would propose them.
## Decisions
