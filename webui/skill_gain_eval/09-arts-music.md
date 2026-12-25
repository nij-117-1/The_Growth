# Arts and music skills: music, drawing, observation and expression

## Summary

**Verdict:** the app has a good small start. It has two real music drills (ear and rhythm), two drawing tools (colour and figure timer), many practice prompts and AI feedback. It cannot yet take a beginner to competence in music. There is no lesson order, nothing is remembered from the music drills, and the app never hears you sing or play.

**Biggest gap:** music practice leaves no trace and leads nowhere. Ear and rhythm scores vanish when you leave the page, today's suggestion never offers these drills, and choosing "music" as your field does not change what is suggested.

**Scores**
- Listening and ear: 5/10
- Rhythm: 4/10
- Singing: 2/10
- Playing an instrument: 3/10
- Making music (tunes and songs): 4/10
- Drawing and visual art: 5/10
- Observation: 7/10
- Artistic expression (writing, performance, photo, making): 5/10

Music overall is about 3.5/10. Scores are my judgment from reading the code. The app was not run.

## Who the user is and what they need

An assumption: an adult beginner or returning hobbyist with 10 to 20 minutes a day, maybe a cheap guitar or keyboard, maybe only their voice, often a phone.

They want to know where they stand, what to learn first, to hear whether they were right, to see that they are better than last month, and to finish a song or a drawing they can show someone. The best moment today is tapping a rhythm back and being told "you tend to be late". The worst is singing for ten minutes and having only a text box to describe it in.

## Listening and ear: 5/10

**What helps today**
- A real drill that plays sound and checks the answer: higher or lower, easy intervals (the distance between two notes), all 12 intervals, and four chord types (`src/features/gym/studio/lib/music.ts:28`, `:35`, `:42`, `:49`).
- After a wrong answer you can play your choice and the right one to compare (`src/features/gym/studio/components/EarTrainer.tsx:74`).
- It works with no AI, and sound stays in the browser.

**Where it falls short**
- No teaching first. A beginner is asked to name a "Perfect 5th" without having heard one labelled or been given a memory hook.
- The score resets when you change mode or leave (`EarTrainer.tsx:15`, `:54`). There is no starting level, history or trend.
- The jump from 3 intervals to all 12 is very steep, with nothing in between.
- "Higher or lower" always uses the same, fairly wide gap, so it never gets harder.
- Intervals only go upward, one note after the other. No falling or together intervals, no scales, no melody copying, no chord progressions.

**How to make it better**
- Add "Meet the sound" before each level: play it, name it, give a familiar tune as a hook.
- Add levels that open one or two sounds at a time, and pick more of the ones you miss.
- Save each round and show "You mix up 4th and 5th" and accuracy by week.
- Add a 2-minute starting check that places you on a level.
- Add "play it back": hear three notes, then tap them on an on-screen keyboard.
- Offline: hum the first two notes of a song and name the gap, then check it in the app.

## Rhythm: 4/10

**What helps today**
- Listen, then tap back, with a count-in. Touch, mouse and keyboard work.
- Scoring is honest and useful: hits, misses, extra taps, and whether you run early or late (`RhythmTrainer.tsx:146`). Audio delay is partly corrected, with a warning about wireless headphones.
- Three levels and three speeds.

**Where it falls short**
- Only 5 patterns per level, all one bar in four beats (`src/features/gym/studio/lib/rhythm.ts:11`). You memorise them quickly.
- The pattern is always drawn and written out (`RhythmTrainer.tsx:97`, `:104`), so you can copy by eye without listening.
- No note or rest symbols, no 3-beat or 6-beat time, no swing, no longer phrases.
- No plain metronome (a steady click to practise with), although the music prompts ask you to use one.
- Results are not saved.

**How to make it better**
- Add a "Hide pattern" switch, on by default after the first level.
- Make patterns from building blocks so there are hundreds, two to four bars long.
- Add a metronome with tempo, beats per bar and "drop out" bars where the click goes silent and you must hold time.
- Show each tap on the bar against the note, so you see where you drifted.
- Add an optional delay calibration (tap with 8 clicks).
- Offline: clap or walk the pattern while counting aloud, then test it in the app.

## Singing: 2/10

**What helps today**
- Prompts such as "singing intervals" and "Sing one song. Which notes were hard to reach?" (`studios.ts`, `exercises.ts:115`).
- The app is honest: the AI is told it cannot hear you and must not claim to (`exercises.ts:23`).

**Where it falls short**
- No way to record yourself, although a task says "Record yourself, listen back".
- No pitch check, no reference note to match, no starting range, no warm-ups, no breathing lesson aimed at singing, no vocal health advice (stop if your throat hurts).
- Feedback is only as good as your own description, and a beginner often cannot tell they are out of tune.

**How to make it better**
- "Match the note": play a note, listen through the microphone on the device only, and show a needle for too low or too high.
- A record and replay button beside the reference note, with takes kept on the device.
- A range finder, then exercises that stay inside your range.
- A short path: hold one note, match notes, sing steps, sing a simple song.

## Playing an instrument: 3/10

**What helps today**
- Daily drills (slow practice, half speed, scales) and a "Practice feedback" tool that asks what you played and where it broke (`exercises.ts:115`).
- The separate Practice Log has a timer and records minutes, focus, effort, feeling and notes (`src/features/practice/practice-log/types.ts:4`). It suits instrument practice.
- Visual Feedback can comment on a photo of your posture, and even mentions guitar (`src/features/practice/visual-feedback/lib/rubrics.ts:85`).

**Where it falls short**
- The app never asks which instrument you play. No chord shapes, fingerings, tuner, notation or song list.
- The Practice Log and Visual Feedback are not linked from the Music studio (searched the gym folder).
- Time logged there is not counted in Mind Gym's "days practised" (`src/app/(authenticated)/gym/page.tsx:49`).
- Nothing says what to learn next.

**How to make it better**
- Ask instrument and level once, then offer a 4-week starter path with a clear "you can move on when..." test.
- Add a tuner and metronome inside one practice screen: pick a piece, set a target speed, log the fastest clean speed. A speed chart is honest progress without the app judging sound.
- Link the Practice Log and posture check from the Music studio, and count logged time everywhere.
- Encourage real life: "play it for one person this week". Suggest a teacher or a jam group, since hand technique is hard to learn alone.

## Making music (tunes and songs): 4/10

**What helps today**
- Melody and chord builder, Songwriting, and small projects such as an eight-bar melody (`exercises.ts:109`, `:112`).
- Every exercise has ready-made tasks, so it works without AI, and keeps past attempts beside the task.

**Where it falls short**
- You type "C Am F G" but cannot hear it. For a beginner this removes the whole point.
- No piano keys, no lyric-and-chord sheet, and no way to keep several versions of one song (attempts are filed by exercise, not by song).
- The AI judges from letters only and may be wrong. The screen says so.

**How to make it better**
- Add a "Play" button that sounds the typed chords and notes, reusing the existing tone maker (`components/audio.ts`).
- Add a tap-to-enter keyboard and chord buttons with the key's chords highlighted.
- Add "My songs": one song with lyrics, chords, recordings and versions.

## Drawing and visual art: 5/10

**What helps today**
- Figure drawing timer with 30 seconds to 5 minutes, pause and chime. You can use your own reference pictures, which stay on the device (`FigureTimer.tsx:144`).
- Colour trainer: match a colour with a score, or find the opposite colour.
- Drills for shapes, perspective and style, plus photo feedback. Visual Feedback has a proper art scorecard (proportion, composition, line, value, expression) and compares with your earlier attempt (`rubrics.ts:24`, `visual-feedback/actions.ts:48`).

**Where it falls short**
- No path from "I cannot draw" upward, and no first drawing kept as a starting point.
- In the studio, photos are not saved (`ExerciseRunner.tsx:157`), and a photo-only attempt is listed as "(photo)" (`src/features/gym/actions.ts:133`). You cannot put last month's drawing beside today's.
- The better art feedback tool is not linked from the Art studio.
- The stick figures are random lines. They train quick gesture a little, but not bodies, hands or faces, and some poses may look unnatural (not tested).
- No worked examples or pictures: "one-point perspective" is named but never shown. No value (light to dark) trainer.
- Colour scores and figure sessions are not saved.

**How to make it better**
- Keep a small picture of each drawing, only if the user agrees, and show a timeline.
- Add a "Day 1 drawing" that is repeated monthly.
- A 6-step beginner path: lines, shapes, values, perspective, proportion, figure, each with a diagram.
- Link Visual Feedback from the Art studio.
- Let the timer use openly licensed photos, using the image search that Observation Trainer already has.
- Offline is natural here: draw on paper, photograph, compare.

## Observation: 7/10

**What helps today**
- The strongest arts-related tool. Observation Trainer lets you look at a picture, optionally on a timer, write what you saw, then get a score and the details you missed. A coach mode gives hints and asks you to look again.
- You choose your purpose (art study, for example), and it can find openly licensed pictures.
- Recent scores of a piece of work are kept, up to 10 (`ObservationTrainerPage.tsx:36`, `:127`).

**Where it falls short**
- It lives under Practice. The Art studio does not point to it.
- Scores come from AI and pictures differ in difficulty, so they are not a steady measure of progress.
- I saw no long-term view across pictures, and no real-world looking exercise in it.
- Nothing builds listening observation for music beyond the ear drill.

**How to make it better**
- A link from Drawing and Photo studios.
- "Draw what you remember" after a timed look, then compare.
- A weekly "look around you" task with a next-day recall check.
- A skill trend by category (background, light, text, spatial).

## Artistic expression (writing, performance, photo, making): 5/10

**What helps today**
- Eight studios plus "Any other field", each with learn, drill, study a master, project and feedback tools (`studios.ts`, `exercises.ts`).
- Gentle, varied tasks. Feedback is judged against the person's own goal. Safety notes are built in.
- "My work" collects attempts and shows first and latest text side by side.

**Where it falls short**
- Wide but shallow: each tool is a prompt and a text box, with no order or levels.
- "Study a master" shows no work to look at or listen to.
- Performance and dance cannot be recorded or watched back.
- No safe way to share with another person and get a human reaction.

**How to make it better**
- Record and replay for performance, kept on the device.
- A "finish and show" step for every project, with an export.
- For masters, give a link or search words to a real, legal source.

## What to build next

1. **Save drill results and show progress** (ear, rhythm, colour, figure). Benefit: "I am better than last month". Also count these as practice days. Effort M. Impact high.
   - Screen: under each drill, "This week 72%, last week 60%", weakest item, and one button "Practise my weak ones". Empty state: "Play 10 questions to set your starting point". If saving fails, keep playing and say so.
2. **A beginner music path with a starting check.** Ask instrument or voice, then show four weeks of small steps mixing ear, rhythm and playing. Put it at the top of the Music studio and in today's suggestion. Effort L. Impact high.
   - Phone: one card "Today, 10 minutes" with three steps. Desktop: path on the left, today's step on the right.
3. **Hear what you make, plus a metronome.** Playback for typed chords and notes, and a steady click. Effort S to M. Impact high.
4. **Record, replay and match the note.** On the device only, asking for the microphone only when pressed, with a clear message if refused. Effort M for record, L for reliable pitch matching. Impact high for singers.
5. **Art progress shelf.** Opt-in thumbnails, monthly redraw, and links from the Art studio to Visual Feedback and Observation Trainer. Effort S for links, M for shelf. Impact medium to high.

Leave out for now: AI judging of recorded performances, and social feeds or streak pressure.

## Fix first

1. **Today never suggests the four hands-on drills.** It ranks only the written exercises (`gym/page.tsx:42`). Ear, rhythm, colour and figure tools are a separate list (`studios.ts:128`). Effort S.
2. **"Which field?" does not shape today's pick.** The field is saved (`journey/lib/profile.ts:10`) but the ranking only looks at the four areas (`journey/lib/pick.ts:41`). A music fan may be offered woodwork. Effort S.
3. **Music studio links.** Add Practice Log and posture check; add Visual Feedback and Observation Trainer to Art. Effort S.
4. **Colour trainer starts with the same first question every visit** (`ColourTrainer.tsx:25`, `:74`). Effort S.
5. **Activity log and XP do not receive these practices.** `recordActivity` is defined (`activity-log/lib/store.ts:35`) and I found no caller. This is uncommitted work and may be unfinished.
6. **No arts goal in My Path.** Starter packs are medicine, sport and general only (`path/types.ts:5`). Path does send drawing tasks to Visual Feedback (`path/today/lib/content.ts:121`), but I saw nothing for music. Effort M.

## Bold ideas (all untested)

- **Call and answer:** the app plays a short phrase, you sing or tap a reply, and it builds on your answer like a jam partner.
- **Song in 30 days:** pick one real goal, such as a birthday song. Every drill that week comes from that song's rhythm, notes and chords.
- **Then and now:** every month, play your first recording and today's back to back. This may motivate more than any score.
- **Sketch walk:** a phone card for outdoors with a 3-minute timer and one thing to look for. Photograph the sketch later.
- **Listening room:** 5 minutes with one piece of music, answering "what entered? what repeated? how did it make you feel?".

## Open questions and not checked

**Questions for the owner**
- Which music matters most: singing, one instrument, or making songs? It changes what to build first.
- Should recordings and drawings stay only on the device, or be saved to the account?
- Should the app support non-Western systems (for example Indian ragas and talas)? Today note names and drills are Western.

**Checked:** code for the Mind Gym studios, their exercises and drills, the gym today pick, and parts of Observation Trainer, Visual Feedback, Practice Log and My Path. The music, rhythm, colour and studio exercise tests pass.

**Not checked**
- The app was not run. Sound quality, tap delay on real phones, screen layout and screen reader behaviour are unknown.
- The quality and accuracy of AI feedback.
- Practice Log insights, the Linguistic pronunciation tools (which may hold reusable microphone code), and whether general learning tools build good music or art plans.
- "I found none" claims rest on text searches of `src/`.
