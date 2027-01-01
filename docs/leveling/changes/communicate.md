# Communicate

- **Area:** speaking and conversation practice. 17 routes under `/communicate`.
- **Code:** pages are in `webui/src/app/(authenticated)/communicate/`. Feature code is under `webui/src/features/`.

## Common changes

These apply to the training pages below. Each section says when one does not.

- Finish panel when a piece of work is finished (S04, built per app in W03). Put its data together on the server from the entries just recorded.
- Record from a server action with a fixed label and a stable key. No user text or AI text in the label or key.
- Accept `?topic=` (at most 200 characters) and fill the topic or situation box with it. Nothing starts by itself. Today no page here reads `?topic=`.
- Skill switch where listed. Today every app here uses `features/ai/lib/structured`, which sends no skill. So they all behave as General mode now. Pass the chosen skill and subskill as `masterSubject` (S04C, S04D).
- `features/practice/joke-coach/lib/generate.ts` and `features/practice/flattery-trainer/actions/index.ts` pass `masterSubject: null`. Replace it with the chosen skill.
- Skill mode picks the topic only. It never changes difficulty or judge rules. The mode and skill are saved with the result.
- A debate or talk cannot be timed sensibly, so there is no Practice/Test switch (`GAME_RULES.md`, "Practice mode and Test mode").
- AI-judged work uses the separate judge from `features/system/judge/` (S04A). It grades only the person's own words. XP comes from code.
- Difficulty is fixed when the task is made. Keep it on the server, or check it there. Do not take it from the finish request.
- Learning note for each finished practice (S04B). Never copy private text into it.
- Log area: speaking apps move from `craft` to `people` for new entries (`GAME_RULES.md`, "Areas").
- Time is counted by the time beat (S03). No page change. A running recording counts as input.
- Keep the touch sizes set in `app/(authenticated)/communicate/layout.tsx`.
- XP today, from `features/activity-log/lib/xp.ts`: `measured` 30, `session` 20, `self` 5.

## /communicate/chat-rooms — Chat rooms list
- Today: lists your rooms with topic, people and turn mode. Opens or deletes a room, or starts a new one.
- Code: `features/chat-rooms/components/rooms-list.tsx`, `features/chat-rooms/lib/room-store.ts`.
- Loop: none.
- XP: none. Talking gives no XP, and a room has no finish point.
- Skill: no switch. Practice/Test no.
- Merge: none (K01, stays separate).
- Change:
  - [ ] Give it an entry in `features/system/lib/loop.ts` marked as no loop stage, so the MERGE_MAP test passes.
- Design: no new block. Same layout on phone and desktop as today.
- Step: S04 for the `loop.ts` entry. No W card lists `features/chat-rooms`.
- Done when: the list works as before and no log entry is ever written from rooms.

## /communicate/chat-rooms/[roomId] — One chat room
- Today: group talk with several agents. Catch up, download, edit, raise your hand, run a round.
- Code: `features/chat-rooms/components/room-view.tsx`, `features/chat-rooms/lib/room-turn.ts`.
- Loop: none.
- XP: none. It is chat. The chat-exercise judge covers only the four agents named in `GAME_RULES.md`.
- Skill: no switch. Practice/Test no.
- Merge: none.
- Change: no change in the current steps.
- Design: as today. No Finish panel.
- Step: no step yet.
- Done when: old rooms open and talk as before.

## /communicate/chat-rooms/[roomId]/edit — Edit a room: no change (settings form, no finished work)

## /communicate/chat-rooms/new — New room: no change (setup form, no finished work)

## /communicate/clarity-trainer — Say It Straight
- Today: the AI gives a work situation, you answer, it scores 1 to 10 and shows what to cut. You can try again, and ask for a tightened version or a model answer.
- Code: `features/practice/clarity-trainer/` (`actions/index.ts`, `components/pages/ClarityTrainerPage.tsx`, `components/results/ClarityTrainerResult.tsx`).
- Loop: Practise.
- XP: today `measured`, area `craft`, key `practice:clarity:<hash of the whole request>`. So every reworded try earns again. New: one entry per scenario, area `people`, with difficulty (easy, medium, hard, advanced become Easy, Normal, Hard, Expert), result from the judge, and retries. Judged by AI.
- Skill: skill switch and subskill yes. Practice/Test no (open question 1).
- Merge: G14, only if approved.
- Change:
  - [ ] Make the judge from S04A grade here. This is the pilot. Keep the current coach notes as feedback.
  - [ ] Key the log entry by scenario, so the best try counts (F1 rule), in `actions/index.ts`.
  - [ ] Help buttons: "Try again (fewer XP)" on the second try. "Show the answer" for the model answer and the tightened version when asked before the last try.
  - [ ] Finish panel below the coach report, with "Judge again" once.
  - [ ] Skill switch and subskill in the scenario setup. Send them in `lib/generate.ts`.
  - [ ] Next step: a harder scenario. Quiet link: Extempore.
- Design: skill switch at the top, Help buttons by the answer box, Finish panel after the report. Phone: one column, panel last. Desktop: report and panel in the result column.
- Step: S04A (judge), then W03.
- Done when: two tries on one scenario give one entry with the better result and one help counted. A new scenario gives a new entry.

## /communicate/confidence-builder — Confidence Builder home
- Today: suggests the next small real-life task, keeps your task sets, and shows history with before and after ratings.
- Code: `features/practice/confidence-builder/components/ConfidenceBuilderPage.tsx`, `ActiveRound.tsx`, `actions.ts`, `lib/next-step.ts`.
- Loop: Practise.
- XP: `self`, area `people`, key `practice:confidence:<round id>`, 5 XP with the daily tick cap. Recorded when the round is finished. No change: a real-life task cannot be checked by the app.
- Skill: skill switch yes on new sets (see the new page). Practice/Test no.
- Merge: none (K01).
- Change:
  - [ ] Finish panel after the after-rating and finish, on this page and on a task set. Keep the "Trying counts" message.
  - [ ] Next step: the task from `lib/next-step.ts`.
  - [ ] The ratings are personal. Do not put them in the log or learning note.
- Design: Finish panel where the saved result shows now. Phone and desktop: one panel in the main column.
- Step: W03.
- Done when: finishing one task shows 5 XP, or 0 with the cap reason, and one next task.

## /communicate/confidence-builder/[id] — One task set
- Today: shows the set, the task in progress and a link to raise the comfort level when ratings rise.
- Code: `features/practice/confidence-builder/components/ConfidenceSetPage.tsx`.
- Loop: Practise.
- XP: the same entry as the home page. Nothing extra.
- Skill: the set keeps the skill and subskill it was made with. No switch here. Practice/Test no.
- Merge: none.
- Change:
  - [ ] Show the saved mode and skill in words.
  - [ ] Use the same Finish panel when a round finishes here.
- Design: as above.
- Step: W03.
- Done when: a round finished here gives the same single entry and panel.

## /communicate/confidence-builder/new — New task set
- Today: choose an area and comfort level, and the AI writes small tasks. Keeps a draft on the device. Reads `?focus=` and `?comfort=`.
- Code: `features/practice/confidence-builder/components/ConfidenceCreatePage.tsx`, `actions.ts`.
- Loop: Practise.
- XP: none. Making a set is not finished work.
- Skill: skill switch and subskill yes, as theme only. Practice/Test no.
- Merge: none.
- Change:
  - [ ] Skill switch and subskill above the form. Save them with the set and send them in `actions.ts`.
  - [ ] `?topic=` fills the area. `?focus=` keeps winning over it and over the draft.
- Design: skill switch at the top of the form on both sizes.
- Step: W03.
- Done when: in General mode the request names no skill. The comfort link still works.

## /communicate/debate — Debate Engine
- Today: pick a topic and side, argue against an AI debater, get a judge's verdict with 0 to 10 per side. Keeps sessions and a record.
- Code: `features/practice/debate/` (`components/pages/DebatePage.tsx`, `actions/index.ts`, `lib/generate.ts`, `lib/turn.ts`, `lib/coach.ts`).
- Loop: Practise.
- XP: none today. Nothing reaches the log. New: on the verdict, `measured`, area `people`, key `practice:debate:<debate id>`, Normal difficulty (the app has none), judged by AI.
- Skill: skill switch and subskill yes. Practice/Test no.
- Merge: none (K01).
- Change:
  - [ ] Add a server finish step in `actions/index.ts` that judges and records once per debate.
  - [ ] Judge only the statements the person typed. The app can also write a turn for your side: those do not count, and a debate with none of your own is not a real attempt.
  - [ ] XP comes from the judge's rules, not from who won or `pro_score` and `con_score`.
  - [ ] Skill mode for the whole debate: topic, debaters, turns and judge keep the starting mode. Check `lib/turn.ts` by hand.
  - [ ] Coaching on a statement already sent stays free.
  - [ ] A debate tests "answering objections" for a speaking skill. For other skills it is only a theme. Set this in `loop.ts`.
  - [ ] Finish panel under the verdict, with "Judge again" once. Next step: a new debate on the same topic from the other side.
- Design: skill switch in the Set up stage, Finish panel in the Verdict stage. Phone: below the verdict. Desktop: beside or below it in the board.
- Step: S04C (switch), S04D (subskill), W03 (log and panel).
- Done when: one judged debate gives one entry. Judging twice keeps the better one. A General mode debate sends no skill name.

## /communicate/everyday-talk — Everyday Conversations
- Today: pick who, describe the scene, talk a few turns with the AI, get feedback with no score. "Run it again with this line". Can be filled from a hard conversation plan with `?plan=`.
- Code: `features/gym/feel/components/Talk.tsx`, `features/gym/feel/actions/talk.ts`.
- Loop: Practise.
- XP: `session`, area `people`, key `gym:talk:<hash of messages>`, on feedback. Nothing is logged on a safety concern. Keep flat 20: this app gives no score on purpose.
- Skill: no switch (open question 2). Practice/Test no.
- Merge: G13, only if approved.
- Change:
  - [ ] Finish panel under the feedback. Calm wording. No panel on a safety concern.
  - [ ] Next step: "Run it again with this line", and a harder run with "they keep pushing".
  - [ ] `?topic=` fills the situation. `?plan=` wins when both are there.
  - [ ] The back link says "Feel". Point it to where the person came from, or to Train after S12.
  - [ ] Owner of `actions/talk.ts` is W03, not W08.
- Design: Finish panel in the right column on desktop, below the feedback on phone.
- Step: W03.
- Done when: asking feedback twice on one chat gives one entry. A safety concern gives no entry and no panel.

## /communicate/executive-eq — Executive EQ
- Today: a simulated senior meeting. Each reply can go to the coach or to the other person. Grades, hints and a debrief.
- Code: `features/practice/executive-eq/` (`actions/index.ts`, `components/pages/ExecutiveEqPage.tsx`, `components/results/DebriefPanel.tsx`).
- Loop: Practise.
- XP: today `session`, area `people`, key `practice:executive-eq:<day>`, on the first coached reply. So it is once a day and before the meeting ends. New: one entry per finished meeting, `measured`, difficulty Rising Star, Seasoned Exec, Ruthless Board, Crisis Mode as Easy, Normal, Hard, Expert (custom text is Normal), judged by AI.
- Skill: skill switch and subskill yes. Practice/Test no.
- Merge: G13, only if approved.
- Change:
  - [ ] Add a clear "Finish meeting" point and judge the person's replies there.
  - [ ] New key `practice:executive-eq:<meeting id>`. Old day keys stay untouched.
  - [ ] Help buttons: "Hint (fewer XP)" on the suggested reply. "Try again (fewer XP)" when a coached draft is rewritten before sending (open question 3).
  - [ ] Finish panel with the debrief. Next step: the same meeting one level harder.
- Design: Finish panel above the debrief details. Phone: one column. Desktop: in the board.
- Step: W03.
- Done when: two finished meetings in one day give two entries. A hint lowers the bonus and never the 20.

## /communicate/extempore — Extempore
- Today: get or type a topic, record a talk, listen, rate yourself, then ask for an AI rating of four points (1 to 5). A "My stories" tab keeps stories to tell.
- Code: `features/practice/extempore/` (`components/Extempore.tsx`, `Practise.tsx`, `TakeReview.tsx`, `actions.ts`), `features/practice/story-bank/`.
- Loop: Practise.
- XP: `session`, area `craft`, key `practice:extempore:<take id>`, when recording stops. Telling a story is `self`, area `people`, key `practice:story-told:<id>`. New: area `people` for takes. Keep flat 20 until open question 4 is answered. Self-ratings never give XP.
- Skill: skill switch and subskill yes (topic suggestions use it). Practice/Test no. Its speaking timer is part of the exercise.
- Merge: G14, only if approved. Home of that group. The stories tab stays.
- Change:
  - [ ] Change the area in `actions.ts`.
  - [ ] Finish panel on the review step. Do not interrupt recording or playback.
  - [ ] Skill switch by the topic step. Send it in `newTopicAction`.
  - [ ] `?topic=` fills the topic step.
  - [ ] Next step: one more take on the same topic, using the AI's next step.
- Design: Finish panel after the ratings. Phone: below them. Desktop: in the review column.
- Step: W03.
- Done when: one take gives one entry in `people`, also when rated twice.

## /communicate/flattery-trainer — Flattery Trainer
- Today: pick a person and how they take praise, chat briefly, get coaching with four scores (0 to 10). Retry with the stronger line.
- Code: `features/practice/flattery-trainer/` (`actions/index.ts`, `components/FlatteryTrainerPage.tsx`, `lib/score.ts`).
- Loop: Practise.
- XP: today `measured`, area `people`, key `practice:flattery:<hash of conversation>`, on the report. New: add difficulty (Easy, Medium, Hard as Easy, Normal, Hard), result from the judge, and retries. Judged by AI.
- Skill: skill switch and subskill yes (theme). Practice/Test no.
- Merge: G13, only if approved.
- Change:
  - [ ] Key by moment, not by conversation text, so a retry keeps the best and earns no new full entry.
  - [ ] "Try again (fewer XP)" on retry. Trying the coach's stronger line counts as answer shown.
  - [ ] Reuse the current report as the judge input where it fits. The judge stays a separate call.
  - [ ] Finish panel under the report. Next step: a new moment with the next harder person.
- Design: Finish panel after `ReportCard`. Phone and desktop: one column, as now.
- Step: W03.
- Done when: a moment and its retry give one entry with the better result.

## /communicate/hard-talk — Hard conversation
- Today: a five-part plan (calm, understand, words, rehearse, talk), a follow-up date, "I had the talk" or "Not yet", print. Sends you to Everyday Conversations to rehearse.
- Code: `features/people/components/HardTalk.tsx`, `features/people/actions.ts`.
- Loop: Plan.
- XP: `self`, area `people`, key `tools:hard-talk:<plan id>`, when you had the talk. "Not yet" and delete remove it. No change. Saving a plan gives nothing.
- Skill: no switch (private, about real people). Practice/Test no.
- Merge: G13, only if approved. It is a plan, not an engine: keep this screen.
- Change:
  - [ ] Small Finish panel after "I had the talk". Quiet wording, no quest pressure.
  - [ ] Next step after saving stays "Rehearse it". `?plan=` is the handoff: never put plan text in the address.
  - [ ] No learning note (people data).
  - [ ] Keep the safety notice above everything.
- Design: Finish panel in the status area near the top. Same on phone and desktop. It does not print.
- Step: W03 (only Hard conversation from `people`).
- Done when: "I had the talk" adds one entry, "Not yet" removes it, and no plan text is in the log or address.

## /communicate/joke-coach — Joke Coach
- Today: three tabs. "Work on a joke" scores and rewrites. "Practice" gives drills scored 0 to 10. "Saved" keeps jokes.
- Code: `features/practice/joke-coach/` (`actions/index.ts`, `components/modes/`, `components/pages/JokeCoachPage.tsx`).
- Loop: Practise.
- XP: today `session`, area `craft`, key `practice:joke:<hash of request>`, on a drill attempt only. Reviewing a joke gives nothing. New: area `people`, `measured` for a drill, result from the judge, Normal difficulty unless the drill's 1 to 5 rating is mapped (open question 5).
- Skill: skill switch and subskill yes (theme). Practice/Test no.
- Merge: G14, only if approved.
- Change:
  - [ ] Log once per drill, keeping the best try. "Try again (fewer XP)" for a second attempt.
  - [ ] Finish panel after a drill result. "Work on a joke" shows no XP panel (open question 6).
  - [ ] Next step: "Next drill" (already builds on the gaps).
- Design: Finish panel under the drill feedback. Phone and desktop: inside the Practice tab.
- Step: W03.
- Done when: a drill gives one entry in `people`. Saving or reviewing a joke gives none.

## /communicate/negotiation — Negotiation Practice
- Today: set a brief, talk to the other side, ask a coach first if you want, then "End & evaluate" for a score out of 100 and six skills. Keeps a progress list.
- Code: `features/practice/negotiation/` (`actions/index.ts`, `components/pages/NegotiationPage.tsx`, `components/results/`).
- Loop: Practise.
- XP: today `session`, area `people`, key `practice:negotiation:<scenario id>`, on evaluation. New: `measured`, difficulty beginner, intermediate, advanced as Easy, Normal, Hard, result from the judge. Judged by AI.
- Skill: skill switch and subskill yes. Practice/Test no.
- Merge: G13, only if approved.
- Change:
  - [ ] Record difficulty and result in `evaluateSessionAction`. Reuse the scores as feedback.
  - [ ] "Same brief, fresh talk" makes a new id today. For XP it is the same task: key it by the brief.
  - [ ] "Ask coach first" before sending is a hint: label it "Hint (fewer XP)" (open question 3).
  - [ ] Finish panel with the report. Next step: a new brief, one level harder.
  - [ ] Skill switch in the brief form.
- Design: Finish panel above `NegotiationReport`. Phone: one column. Desktop: in the board.
- Step: W03.
- Done when: repeating one brief adds no second full entry. A new brief does.

## /communicate/real-situations — Real situations
- Today: pick a field and a moment, talk it through, get short feedback with no score. Saves feedback and shows where you left off. Uses your path.
- Code: `features/path/situations/` (`components/Situations.tsx`, `Practice.tsx`, `actions.ts`).
- Loop: Practise.
- XP: `session`, area `people`, key `path:situation:<feedback id>`, on feedback. Deleting the feedback removes it. Nothing on a safety concern. Keep flat 20: no score on purpose.
- Skill: skill switch and subskill yes (theme). Practice/Test no.
- Merge: G13, only if approved. This is the home of that group.
- Change:
  - [ ] Finish panel under the feedback. None on a safety concern.
  - [ ] Every feedback request makes a new id, so one talk can earn twice. Key by the conversation, as `talk.ts` does.
  - [ ] Skill switch on the picker. Send it in `actions.ts`.
  - [ ] `?topic=` opens "Describe your own situation" filled in.
  - [ ] Next step: the same moment again with the change to make.
  - [ ] If G13 is approved: a Choose-first page here with cards for the six apps, `?tool=` opens one directly. Engines stay separate.
- Design: Finish panel after the feedback. Phone: one column. Desktop: left column, saved feedback stays on the right.
- Step: W03.
- Done when: asking feedback twice on one talk gives one entry.

## Merge notes

Only if `MERGE_DECISIONS.md` says `yes`. Today G13 and G14 are not decided.

- G13 Conversations: Choose-first page at `/communicate/real-situations`. Cards: Real situations, Everyday Conversations, Hard conversation, Negotiation, Executive EQ, Flattery. Old addresses redirect to `?tool=`. Keep `?plan=` working through the redirect.
- G14 Speaking: Choose-first page at `/communicate/extempore`. Cards: Extempore, Say It Straight, Joke Coach.
- The log and quests name the activity, not the group. Sessions and saved data keep their stores.
- Shared links to update then are for S12: `features/navigation/`, `config/navigation-areas.ts`, `features/skill-workspace/lib/starter-packs.ts`.

## Open questions

1. Say It Straight has a speaking timer and typed answers. Should it get the Practice/Test switch? This guide says no.
2. Should Everyday Conversations get the skill switch? It lives under Feel and is about real relationships. This guide says no.
3. Do coach-first checks (Negotiation, Executive EQ) count as a hint? "Help lowers the bonus" suggests yes, but the apps offer coaching as the normal flow.
4. Extempore is in neither the AI-judged list nor the flat-20 list in "When the AI decides". Which is it?
5. Which difficulty do Debate and Joke Coach drills use? This guide uses Normal.
6. Should reviewing your own joke in "Work on a joke" earn anything?
7. Everyday Conversations, Real situations give no score on purpose. This guide keeps them at flat 20, so they can never count as a good result for a trial. Is that wanted for a speaking skill?
8. Chat rooms is in no W card. Is "no XP, no Finish panel" right?
9. The Communication starter pack has no Prove app (noted in S06A). Which app fills it?
