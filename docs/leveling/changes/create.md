# Create

- **Area:** creative exercises, Craft Studios and their tools, Story Sayer, Visual Feedback, Daily Task, and the two `/example` pages. Routes: `/create/*`, `/example`, `/example/settings`.
- **Common changes:**
  - Training pages get an entry in `features/system/lib/loop.ts` (S04), the Finish panel and one next step (W05).
  - Nothing here has a Finish panel, `?topic=` or a Handoff today.
  - AI pages follow the active skill today through `app/(authenticated)/create/layout.tsx` or their own actions. The Skill switch (S04C, S04D) makes that visible. It applies to the next round, and the server checks the skill id.
  - Making, reading or listening gives no XP. Only finished work does.
  - The Time beat (S03) runs on training pages.
  - Keep the touch sizes in `create/layout.tsx` and all stored data.

## /create — Creative Exercises
- Today: cards for the Create exercises and the "Try it this week" list. Idea Gym and Idea Mixer open their own pages. The others open `/gym/x/<id>`.
- Code: `features/gym/create/components/CreateHub.tsx`, `Tries.tsx`, `features/gym/create/actions.ts`, `features/gym/actions.ts`.
- Loop: Practise.
- XP: a saved exercise writes `gym:attempt:<id>`, area craft, proof `self` (5), with or without AI feedback. A reported try writes `gym:try:<id>`, craft, `self`.
- Skill: skill switch and subskill yes, for the AI-written tasks, as a theme. Practice/Test no.
- Merge: G19, only if approved.
- Change:
  - [ ] In `features/gym/actions.ts`, record a finished Create exercise as `session` (20). Keep the same key and first-save day, so editing adds nothing. The file also serves Think, Feel and Studio, so do not change them by accident.
  - [ ] Keep the reported try as `self`. It is a tick.
  - [ ] Show the Finish panel after a save, in `SavePanel.tsx` and on the `/gym/x/<id>` screen for Create exercises.
  - [ ] Add these pages to `loop.ts`.
  - [ ] If G19 is approved: tabs Exercises, Idea Gym, Idea Mixer with `ToolTabsHub`.
- Design: Tabs page if G19 is approved, else the page stays. Finish panel after a save. Phone: exercises first, then the try list. Desktop: side by side, as today.
- Step: W05.
- Done when: one finished exercise gives one 20 XP entry, saving it again adds nothing, and the panel offers one next step.

## /create/daily-task — Task of the Day
- Today: the AI, or fixed choices, offers small tasks for the active skill. The person picks one, then marks it done with how it felt, or skips it. It asks about pain for physical and mixed skills.
- Code: `features/practice/daily-task/` (`actions.ts`, `components/DailyTaskPage.tsx`).
- Loop: Practise.
- XP: done writes `daily-task:<id>`, proof `self` (5), area by skill kind. It also adds a Practice Log session with minutes. Skip writes nothing.
- Skill: skill switch no, the task is always for the active skill. Subskill yes. Practice/Test no.
- Merge: G01, only if approved. The page then stays reachable from its quest and leaves the menu.
- Change:
  - [ ] Change the proof to `session` (20) in `actions.ts`. Keep the key.
  - [ ] Show the Finish panel after "done". No XP text after "skip".
  - [ ] Let the subskill be chosen and send it to `lib/generate.ts`.
  - [ ] Count it as a side quest (`features/quests`, S06).
  - [ ] Mark it in the S03 list of apps that log their own minutes, so time is not counted twice.
  - [ ] Keep the pain, red-flag and fixed dry-land rules unchanged.
- Design: Finish panel under the finished task. One column on phones. Keep today's desktop layout.
- Step: no step yet for the page itself (see Open questions). S06 covers the side quest.
- Done when: a done task gives one 20 XP entry, a double tap adds nothing, and the existing `actions.test.ts` passes.

## /create/idea-gym — Idea Gym
- Today: pick a question, list ideas with an optional timer, choose the best, then save or get AI feedback. The best idea can go to the try list.
- Code: `features/gym/create/components/IdeaGym.tsx`, `SavePanel.tsx`, `useSaveAttempt.ts`, `lib/ideas.ts`.
- Loop: Practise.
- XP: as `/create`, `self` under `gym:attempt:<id>`. The idea count is also kept as a score for My progress, not as a second log entry.
- Skill: skill switch and subskill yes, for "New question with AI", as a theme. Practice/Test no. Its own timer is part of the exercise.
- Merge: G19, only if approved.
- Change:
  - [ ] `session` XP and the Finish panel, as `/create`.
  - [ ] Pass skill and subskill to `newQuestionAction`. The built-in questions stay general.
  - [ ] Accept `?topic=` as the question. Never overwrite a round in progress.
  - [ ] Next step: "Test this idea this week" or another round.
- Design: Skill switch at the top of setup. Finish panel on the "pick" step. Phone: one column. Desktop: history beside setup, as today.
- Step: W05.
- Done when: one saved round gives one entry, and General mode sends no skill name.

## /create/mixer — Idea Mixer
- Today: two unrelated words, spun, typed or from the AI. The person combines them, then saves or gets AI feedback.
- Code: `features/gym/create/components/Mixer.tsx`, `lib/mixer.ts`, `lib/mixer-history.ts`.
- Loop: Practise.
- XP: `self` under `gym:attempt:<id>`, on save.
- Skill: skill switch and subskill yes, for the AI pair, as a theme. Practice/Test no.
- Merge: G19, only if approved.
- Change:
  - [ ] `session` XP and the Finish panel, as `/create`.
  - [ ] Pass skill and subskill to `newPairAction`.
  - [ ] Accept `?topic=` as the first word, only when the boxes are empty.
- Design: Skill switch above the two words. Finish panel after save. Words side by side on desktop, stacked on phones.
- Step: W05.
- Done when: one saved mix gives one entry and old saved mixes still show.

## /create/story-sayer — Story Sayer
- Today: a list of stories with those due for recall, and a form to start one. It needs a master subject.
- Code: `app/(authenticated)/create/story-sayer/page.tsx`, `features/learning/story-sayer/`.
- Loop: Learn.
- XP: none. The actions never write to the activity log.
- Skill: skill switch and subskill yes, starts in Skill mode. Practice/Test no.
- Merge: none (K01, stays).
- Change:
  - [ ] Accept `?topic=` and fill it into `StartStoryForm.tsx`.
  - [ ] Starting or extending a story gives no XP.
  - [ ] Add the Skill switch with the subskill choice. General mode depends on the open question, because stories are stored per subject.
- Design: Skill switch above the start form. Keep today's order: due first, then stories.
- Step: W05.
- Done when: a topic from another app arrives filled in, and old stories still open.

## /create/story-sayer/[id] — One story
- Today: story, facts and recall tabs. The person grades their own recall (Again, Hard, Good, Easy), which sets the next review.
- Code: `features/learning/story-sayer/components/ThreadView.tsx`, `actions/threads.ts`.
- Loop: Learn, with Review on the Recall tab.
- XP: none today.
- Skill: follows the story's subject. Practice/Test no.
- Merge: none.
- Change:
  - [ ] In `gradeThreadAction`, record a recall once per story per day: key `story:<id>:<day>`, proof `session`, area knowledge. A self-grade is not a score.
  - [ ] An early recall that does not change the schedule gives no XP.
  - [ ] Finish panel after grading. Next step: MCQs on the same topic.
  - [ ] Write one learning note per recall.
- Design: Finish panel inside the Recall tab. Keep the sticky tabs on phones and the side column on desktop.
- Step: W05.
- Done when: grading twice on one day gives one entry, and reading the story gives none.

## /create/studio — Craft Studios
- Today: a box for any field, and one card per studio with today's drill.
- Code: `app/(authenticated)/create/studio/page.tsx`, `features/gym/studio/studios.ts`, `components/ToolCards.tsx`.
- Loop: Practise.
- XP: none, it is a menu.
- Skill: no switch here. The field box already names the field.
- Merge: G20 (home, choose first), only if approved.
- Change:
  - [ ] If G20 is approved: this is the Choose-first page for the studios and tools. Mark the last choice, add "Surprise me", and take the seven tools out of the menu and catalogue. Search still finds each by name.
  - [ ] If not approved: no change to the page.
- Design: Choose-first page. Phone: one card per row. Desktop: card grid.
- Step: W05. The integrator does the menu part in S12.
- Done when: every tool opens in one click from a direct link and in two from this page.

## /create/studio/[studio] — One studio
- Today: today's drill, the studio's own tools, five common tools and related links. The drill and common tools open `/gym/x/<id>`.
- Code: `app/(authenticated)/create/studio/[studio]/page.tsx`, `features/gym/studio/exercises.ts`, `components/TodayMusic.tsx`.
- Loop: Practise.
- XP: none on this page. A saved `/gym/x` exercise writes `gym:attempt:<id>`, craft, `self`.
- Skill: skill switch yes on the AI-written exercises. Subskill yes. Practice/Test no.
- Merge: G20, only if approved (the page stays as it is inside the group).
- Change:
  - [ ] Record a finished studio exercise as `session` (20) in `features/gym/actions.ts`.
  - [ ] Show the Finish panel on the `/gym/x/<id>` screen for studio exercises.
  - [ ] Carry `?skill=`, `?sub=` and `?topic=` from this page into the exercise links.
- Design: no layout change. Finish panel on the exercise screen.
- Step: W05.
- Done when: one finished studio exercise gives one 20 XP entry and offers a next step.

## /create/studio/chord-player — Chord and tune player
- Today: type chords or notes and hear them.
- Code: `features/gym/studio/components/ChordPlayer.tsx`.
- Loop: Practise.
- XP: none. It is a tool with no finished work.
- Skill: no. Practice/Test no.
- Merge: G20, only if approved.
- Change:
  - [ ] Add one quiet next step, "Record yourself", to `/create/studio/recorder`.
  - [ ] Count playing audio as input for the Time beat.
- Design: no layout change.
- Step: W05 (link), S03 (time).
- Done when: using it adds time and no XP.

## /create/studio/colour-trainer — Colour trainer
- Today: match a colour by eye, or pick the opposite colour. Code scores each answer.
- Code: `features/gym/studio/components/ColourTrainer.tsx`, `components/results.tsx`, `actions.ts`.
- Loop: Practise.
- XP: every answer writes a new `gym:studio:<uuid>`, craft, `measured`, label "Studio drill". So each answer gives XP.
- Skill: no switch, code makes the drill. Practice/Test no.
- Merge: G20, only if approved.
- Change:
  - [ ] Log one entry per finished set, not per answer. Keep saving every answer to the drill history.
  - [ ] Give the label the drill name ("Colour trainer"), so the repeat cap is per drill.
  - [ ] Finish panel at the end of a set.
- Design: Finish panel under the set. Phone: controls stay above the panel. Desktop: as today.
- Step: W05.
- Done when: one set gives one entry with its score, and the 7-day accuracy still works.

## /create/studio/ear-trainer — Ear trainer
- Today: listen and name notes, intervals or chords. `?mode=` picks the mode.
- Code: `features/gym/studio/components/EarTrainer.tsx`, `lib/ear-round.ts`, `actions.ts`.
- Loop: Practise.
- XP: every answer writes its own `measured` entry, as the colour trainer.
- Skill: no switch. Practice/Test no.
- Merge: G20, only if approved.
- Change:
  - [ ] One log entry per finished round, with correct and total. Label "Ear trainer".
  - [ ] Map its levels to a difficulty, in the one map from S04D.
  - [ ] Finish panel at the end of a round.
- Design: Finish panel replaces the round's end area. Large answer buttons stay on phones.
- Step: W05.
- Done when: a round of several answers gives one entry.

## /create/studio/figure-timer — Figure drawing timer
- Today: timed poses one after another. A finished or stopped session is saved.
- Code: `features/gym/studio/components/FigureTimer.tsx`, `lib/figure-session.ts`.
- Loop: Practise.
- XP: `measured` with correct equal to total, so it always looks like a full score.
- Skill: no switch. Practice/Test no.
- Merge: G20, only if approved.
- Change:
  - [ ] Record as `session` (20). Free drawing has no judge. Label "Figure timer".
  - [ ] A session stopped with no pose drawn records nothing.
  - [ ] Finish panel. Next step: Visual Feedback.
- Design: Finish panel in the "Done" area. The pose keeps the full screen width on phones.
- Step: W05.
- Done when: one session gives one 20 XP entry with no score.

## /create/studio/metronome — Metronome
- Today: a steady click, with silent bars as a self-test.
- Code: `features/gym/studio/components/Metronome.tsx`, `lib/metronome.ts`.
- Loop: Practise.
- XP: none. Nothing is finished or saved.
- Skill: no. Practice/Test no.
- Merge: G20, only if approved.
- Change:
  - [ ] Count the running click as input for the Time beat.
  - [ ] Add one quiet next step to the Rhythm trainer.
- Design: no layout change.
- Step: W05 (link), S03 (time).
- Done when: it adds time and no XP.

## /create/studio/recorder — Record and listen
- Today: record yourself and compare the first take with the latest. Takes stay in the browser.
- Code: `features/gym/studio/components/Recorder.tsx`, `lib/takes.ts`, `actions.ts`.
- Loop: Practise.
- XP: each take writes a `measured` entry with 0 of 0.
- Skill: no. Practice/Test no.
- Merge: G20, only if approved.
- Change:
  - [ ] Record a take as `session` (20). Music practice has no judge. Label "Recorder".
  - [ ] Finish panel below the takes, without hiding playback.
  - [ ] Keep takes in the browser. Nothing new is uploaded.
- Design: Finish panel under the compare view. Record stays the one large button.
- Step: W05.
- Done when: a take gives one entry under the repeat cap and no sound leaves the browser.

## /create/studio/rhythm-trainer — Rhythm trainer
- Today: hear a rhythm and tap it back. Code scores out of 100. `?level=` picks the level.
- Code: `features/gym/studio/components/RhythmTrainer.tsx`, `lib/rhythm.ts`.
- Loop: Practise.
- XP: one `measured` entry per try, label "Studio drill".
- Skill: no switch. Practice/Test no.
- Merge: G20, only if approved.
- Change:
  - [ ] Send the level as difficulty, fixed before the try, through `logStudioAction`. Label "Rhythm trainer".
  - [ ] "Try again" on the same rhythm keeps one key and the better result, counted as help (`GAME_RULES.md`).
  - [ ] Finish panel with "move up a level" as the next step at 85 or more, as today.
- Design: Finish panel under the marked grid. The tap button stays reachable on phones.
- Step: W05.
- Done when: retrying one rhythm gives one entry, and a new rhythm gives a new one.

## /create/visual-feedback — Visual Feedback
- Today: upload a photo of practice. The AI rates it 1 to 5 per rule, with fixes and a drill. Retake to compare. The photo is not stored. Results are saved only with an active skill.
- Code: `features/practice/visual-feedback/` (`actions.ts`, `lib/schema.ts`, `components/VisualFeedbackPage.tsx`).
- Loop: Prove.
- XP: none. Nothing is written to the activity log.
- Skill: skill switch and subskill yes. Practice/Test no.
- Merge: none (K01, stays).
- Change:
  - [ ] In `generateFeedbackAction`, record after a saved critique: key `visual:<entry id>`, proof `measured`, judge `ai`.
  - [ ] Code turns the ratings into tried, partly or good. No XP number comes from the AI.
  - [ ] Add a real-attempt check. An unrelated photo gives 0, with the reason.
  - [ ] Take the difficulty from the level chosen before the photo is sent.
  - [ ] Show the reasons and "Judge again" once in the Finish panel (S04A). The photo must be picked again, as it is not kept.
  - [ ] Write a learning note with the first fix as the weak point.
  - [ ] Next step: the drill, then retake.
- Design: Skill switch above the form. Finish panel after the result. Phone: camera first. Desktop: as today.
- Step: W05.
- Done when: one critique gives one entry and no photo is stored.

## /example — Example App: no XP or game changes (starter reference page with sample data; still registered in `lib/apps.ts`)

## /example/settings — Example settings: no change (reference page showing the signed-in account)

## Open questions

1. Task of the Day has no owner for its page: W05 does not list `practice/daily-task`, and G01 work is in S09 for the dashboard only. Which card builds it?
2. `features/gym/actions.ts` is shared by Create, Studio, Think and Feel and is in no W05 folder. Who edits it? `gym/x/[id]` too.
3. Should finished Create and studio exercises become `session` (20)? This guide reads `GAME_RULES.md` that way. Today they are `self` (5).
4. How many answers make one set in the colour and ear trainers?
5. Story Sayer stores stories per subject and needs one. Should General mode exist there at all?
6. Visual Feedback: is 4 to 5 "met", 3 "partly" and 1 to 2 "not met"? Without an active skill, should it still give XP?
7. Should `/example` be removed from the app? Not part of leveling.
