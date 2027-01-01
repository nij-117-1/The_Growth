# /personal/notes
Status: stays as is
Address: /personal/notes

## Purpose
A person opens it to write something down now and find it again later.

## What is inside
One page, no sub-apps.

- Private Markdown notes in folders, with search, links, pins and templates.
- Quick capture: one text in, one saved note out.
- To-dos in notes that stay in step with Tasks.
- Image upload, autosave, view modes (live, edit, split, preview).
- Recently deleted, with restore.
- Old Brain Dump notes are copied in on opening. A failure is retried next visit.

Notes are shared across all skills.

## Design
Current layout, up to 1600px wide. Shared states from `features/common` where it already uses them.

```
Phone                  Desktop
┌ Notes ──────────┐    ┌ Notes ──────────────────────────────┐
│ list and search │    │ sidebar, tree | editor    | side    │
│ then one note   │    │ search        | preview   | panel   │
└─────────────────┘    └─────────────────────────────────────┘
```

- Main button: write a new note.
- Empty: the notes empty state with a way to start.
- Loading: the list loads after the Brain Dump import.
- Error: says what failed and keeps the typed text. Older notes not imported yet are said to be safe.
- Done: autosave shows its status. There is no finish moment.

## Flow
1. Open the page.
2. Capture quickly, or pick or create a note.
3. Write. It saves by itself.
4. Find it later by search, links or folders. No next step is offered.

## Connections
- Comes from: `/personal/motivation` (feel.md), "Save to notes" passes the result text as a new note.
- Comes from: the Notes box on a skill board (skills.md).
- Comes from: the notes agent in `/chat` (agents-and-chat.md), which can write notes.
- Goes to: `/tasks` (tasks.md). To-dos are synced both ways: ticking one updates the other.
- Reads: the person's notes folder and pins.
- Writes: notes and images. The page itself logs nothing. A task ticked from a note reaches the log through the task rule (S01), `task:<id>:<day>`.

## Skill and modes
None. It is a plain tool. No skill switch, subskill, Practice/Test or hints. No XP, Finish panel or time beat.

## If the merge is rejected
Not applicable. No merge is proposed (K02).

## Build
No step for the page itself. `../STEPS.md` S01 adds the log call to the note sync actions, and S12 moves the menu entry. Guide: `../changes/personal.md`, `/personal/notes`.

## Done when
- Existing notes open unchanged.
- A to-do ticked in a note is done in Tasks and logs once.
- Writing a note gives no XP.
- The page is reachable from the new menu and search.

## Discussion points
- Menu place. Proposal: under Tools (suggested, not decided). Other: stay in the Personal group.
- Notes and learning notes. Proposal: keep them fully separate, as learning notes are a different file on the skill record. Other: show learning notes here too.
- Next step links. Proposal: none yet (suggested, not decided). Other: offer "Make a task" links.

## Decisions
