# Craft studios
Status: proposed merge G20
Address: `/create/studio`
## Purpose
Open it to practise a craft: get today's task and the tools for it.
## What is inside
Choose first. Each tool keeps its own screen and address.
- Studios (old `/create/studio`): the nine studios (art, music, writing, design, photo, performance, making, business, science) and an "any field" box. Each card shows a task to "Try today".
- One studio (`/create/studio/<studio>`): today's drill, the studio's own tools, five common tools (technique, drill, master, project, feedback) and related links. Exercises open `/gym/x/<id>`.
- Figure timer (`/create/studio/figure-timer`): timed poses. Keeps finished sessions.
- Colour trainer (`/create/studio/colour-trainer`): match a colour or pick the opposite. Keeps drill history and 7-day accuracy.
- Ear trainer (`/create/studio/ear-trainer`, `?mode=`): name notes, intervals or chords. Keeps drill history.
- Rhythm trainer (`/create/studio/rhythm-trainer`, `?level=`): hear and tap back. Keeps results.
- Metronome (`/create/studio/metronome`): steady click with silent bars. Keeps no result.
- Chord and tune player (`/create/studio/chord-player`): type and hear. Keeps no result.
- Record and listen (`/create/studio/recorder`): compare first and latest take. Takes stay in the browser.
## Design
Choose-first page: one card per row on phone, a grid on desktop. The last choice is marked, nothing is preselected, and "Surprise me" picks one. Every activity has a clear way back.

```
Phone               Desktop
[Any field: ____]   [Any field: ________]
[Art      Try..]    [Art] [Music] [Writing]
[Music    Try..]    [..]  [..]    [..]
```

Shared blocks: Choose-first page, Skill switch (exercises only), Finish panel, Handoff.
Main button: "Start" on today's drill, or the tool's own action.
Empty: an empty field box says "Type a field first". Trainers with no history show no figures.
Loading: "Making your task" for AI exercises.
Error: "Could not save the result" and retry. The result stays on screen.
Done: Finish panel at the end of a set, round, session or take.
## Flow
1. Open and pick a studio, or type a field.
2. Pick today's drill or a tool.
3. Finish the exercise, set or round.
4. See the Finish panel. Next step from the list below.
## Connections
- Comes from: the menu, search and skill boards. A handoff or quest passes `?skill=`, `?sub=` and `?topic=`, and the studio page carries them into exercise links.
- Goes to: `/gym/x/<id>`. Art links to `/create/visual-feedback` and `/think/observation-trainer`, photo to `/think/observation-trainer`, music to `/organise/practice-log`, `/create/visual-feedback` and `/create/daily-task` (see `skill-record.md`, `create-visual-feedback.md`, `quest-board.md`, `detective.md`). Figure timer then Visual Feedback. Metronome then Rhythm trainer. Chord player then Recorder. Rhythm at 85 or more offers the next level.
- Reads: studio results, active skill, the typed field.
- Writes: area Craft. Studio exercise: `session` 20 under `gym:attempt:<id>`. Colour and ear: one `measured` entry per finished set, with a drill label. Rhythm: one `measured` entry per rhythm, with difficulty. Figure timer and Recorder: `session` 20. Metronome and Chord player: nothing. Keys for drills start `gym:studio:`.
- Playing audio counts as input for the Time beat.
## Skill and modes
Skill switch and subskill on the AI-written exercises only. No switch on the code-made trainers and tools. No Practice/Test. A rhythm retry keeps one key and the better result, counted as help.
## If the merge is rejected
The studio pages and all seven tools stay as today, with their own menu and catalogue entries. The logging, Finish panel and next steps still apply.
## Build
W05 in `../STEPS.md`; S12 removes the seven tools from the menu; time counting is S03. Guide: `../changes/create.md`.
## Done when
- Every tool opens in one click from a direct link and two from this page.
- One set or round gives one entry, not one per answer.
- The figure timer gives no score, and a stopped session with no pose logs nothing.
- No sound or picture leaves the browser from the Recorder.
- Metronome and Chord player add time and no XP.
- Search finds each tool by name.
## Discussion points
- Music tools leave the menu. Other option: keep direct entries.
- Answers per colour or ear set: 10 (suggested, not decided).
- Studio exercises as `session` 20. Other option: `self` 5 (suggested, not decided).
## Decisions
