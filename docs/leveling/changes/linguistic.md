# Linguistic

- **Area:** the Language pages under `/linguistic`. The code is in `features/linguistic/` and `app/(authenticated)/linguistic/`.

## Common changes

These apply to every training page below. They are not repeated.

- **Languages:** the language pair from Language profiles still decides the language, level and goal. The skill switch never changes it.
- **Log:** record through a server action, with a fixed label and area `language`. Today `recordPracticeAction` (`memory/store.ts`) writes `session` with no score. Add optional `correct`, `total` and `difficulty`, check them on the server, and write `measured` when there is a score.
- **Log key:** today it is activity, topic and day, so a new set on the same topic gives nothing. Use a set id for generated sets, so that new questions count and a repeat does not. The daily repeat cap in `GAME_RULES.md` still applies.
- **Difficulty:** taken from the CEFR level before the work starts. Proposed: A1 and A2 Easy, B1 Normal, B2 and C1 Hard, C2 Expert. This is the difficulty map of S04D.
- **Learning notes:** the place or topic and what went wrong, written with the log entry (S04B). Mistakes still go to learner memory and My Words as today.
- **Finish panel:** replaces or sits under the app's own end screen. The app's own review of misses stays.
- **Handoff:** accept `?topic=` where there is a topic box or a scene. Also send `?skill=` and `?sub=` on.
- **Skill switch:** today no Linguistic page sends the skill to the AI. Where a page below says yes, General is the start from the menu. Opened from a skill, quest or Coach, it is Skill mode.
- **Help:** "Hint (fewer XP)", "Try again (fewer XP)" and "Show the answer" only where the app has a score. Listening again and "Play slowly" are free.
- **Time:** all training pages send time beats. The hub and Language profiles do not.
- **Merges:** G15 to G18 have no `yes` in `../MERGE_DECISIONS.md`. Keep the pages separate until they do.
- **Looks:** layout follows `DESIGN.md`. Keep each page's adopted design.

## /linguistic — Language hub
- Today: asks for a language pair first. Then "Today's round", progress counts, the pair and level, and all tools.
- Code: `app/(authenticated)/linguistic/page.tsx`, `features/linguistic/language-profiles/components/HubNextSteps.tsx`, `lib/linguistic-sections.ts`.
- Loop: none. It is a menu.
- XP: none. Opening a page gives nothing.
- Skill: no switch. No Practice/Test.
- Merge: none.
- Change:
  - [ ] Point the three shortcuts in `HubNextSteps.tsx` straight at the agent addresses. Today they go through `/translator`, `/rewriter` and `/lesson`, which only redirect.
  - [ ] Show the Language area level beside the progress counts, read from the log.
  - [ ] List this page's apps under Train, group Language.
- Design: phone keeps the compact tool list. Desktop keeps "Today's round" first and the closed directory.
- Step: S12 (menu). W04 for the shortcuts.
- Done when: one primary button starts today's round, and no shortcut goes through a redirect.

## /linguistic/today — Today's Session
- Today: review due words, learn 3 to 5 phrases for a place, answer three times in a scene. Progress is kept in the browser. It logs one `session` entry at the end.
- Code: `features/linguistic/today/`, mainly `components/TodaySession.tsx`, `WrapUp.tsx` and `actions/today.ts`.
- Loop: Practise.
- XP: 20, `session`, key `linguistic:trainer:<placeId>:<day>`, label `Today's Session`. Word reviews in step one log on their own.
- Skill: switch and subskill yes. The skill colours the scene; the place stays. It is a theme and moves no stage. No Practice/Test.
- Merge: none.
- Change:
  - [ ] Replace the buttons in `WrapUp.tsx` with the Finish panel. Keep "What will come back". Main next step: "Practise a longer conversation" (`/linguistic/roleplay?place=`).
  - [ ] Pass the skill and subskill to `todayOpeningAction` and `todayReplyAction`. The lesson cache in `todayLessonAction` must include them in its key.
  - [ ] Skipping every step still logs nothing.
- Design: Finish panel under the session track. Full width on phone, same column on desktop.
- Step: W04.
- Done when: finishing shows XP once, and a reload does not add more.

## /linguistic/everyday — Everyday Life
- Today: a list of places. Each has phrases, replies, words, signs and a self-check marked in code.
- Code: `features/linguistic/everyday/`, mainly `components/SelfCheck.tsx` and `actions/situation.ts`.
- Loop: Learn.
- XP: today `session` when the check ends. Change to `measured` with right out of total.
- Skill: no switch. The places are fixed. No Practice/Test.
- Merge: G15, only if approved. It would add Snap as a tab here.
- Change:
  - [ ] `SelfCheck.tsx` sends `correct`, `total` and a set id with the practice record.
  - [ ] "Try again" on the same set is review: no XP.
  - [ ] Finish panel after the check. Keep "Next stop" as the main next step and "Practise this scene" as the quiet one.
- Design: Finish panel inside the chosen place. On phone it follows the check. On desktop it stays in the right column.
- Step: W04.
- Done when: a finished check logs a score, and "Try again" adds no XP.

## /linguistic/snap — Snap and Learn
- Today: photograph a sign or menu and get each line explained. The photo is not saved.
- Code: `features/linguistic/snap/`, `actions/explain.ts`.
- Loop: Learn.
- XP: today 20 (`session`) just for one explained photo. `GAME_RULES.md` gives reading 0 XP. Propose `scored: false`. See open questions.
- Skill: no switch. The photo decides the topic. No Practice/Test.
- Merge: G15, only if approved.
- Change:
  - [ ] In `explain.ts`, record the practice as unscored. The log label stays `Snap and Learn`.
  - [ ] Add one next step under the result: "Review saved words" (`/linguistic/words`). No XP panel.
  - [ ] Never put photo text in the address, the log or the notes. `data.kind` stays a hashed key only.
- Design: next step at the end of `SnapResultView.tsx`, full width on phone.
- Step: W04.
- Done when: an explained photo shows in the log with 0 XP and has one next step.

## /linguistic/overheard — Overheard
- Today: hear an announcement, pick what to do, then see the words. One question per scene.
- Code: `features/linguistic/overheard/`, mainly `components/OverheardPlayer.tsx`.
- Loop: Practise.
- XP: today `session`, once per place and day, right or wrong. Change to `measured` with 0 or 1 out of 1, one key per scene id.
- Skill: switch no. The place sets the topic. No Practice/Test.
- Merge: G16, only if approved. Numbers would be a tab.
- Change:
  - [ ] Send the result and `result.id` with the record.
  - [ ] Finish panel after the answer, in compact form. Main next step: "Hear another".
  - [ ] The daily repeat cap limits XP to three scenes a day. Say so in the panel.
- Design: panel below "What was said". On desktop it is in the result column.
- Step: W04.
- Done when: a wrong answer gives 20 XP, a right one more, and the fourth scene shows 0 with the reason.

## /linguistic/numbers — Numbers and Time
- Today: rounds of five heard numbers, made and checked in code. An optional AI reference.
- Code: `features/linguistic/numbers/components/NumberDrill.tsx`.
- Loop: Practise.
- XP: today `session`, once per kind and day. Change to `measured` with right out of 5, one key per round.
- Skill: no switch, it is a drill made by code. No Practice/Test.
- Merge: G16, only if approved.
- Change:
  - [ ] Send the round score where `recordPracticeAction` is called. Show an error if saving fails; today it is silent.
  - [ ] Finish panel in the end-of-round box. "Another round" stays the main step. Reading the reference gives nothing.
- Design: the panel replaces the small result box. Stacked on phone. Desktop keeps the reference beside it.
- Step: W04.
- Done when: each finished round has one entry with its score.

## /linguistic/sounds — Sounds and Script
- Today: letters in small groups, confusable pairs, and drills checked in code. Group progress is kept in the browser.
- Code: `features/linguistic/sounds/components/SoundsPage.tsx`, `Drill.tsx`.
- Loop: Learn.
- XP: today `session`, once per set, mode and day. Change to `measured` with right out of total.
- Skill: no switch, it is a drill made by code. No Practice/Test.
- Merge: none.
- Change:
  - [ ] `Drill.tsx` sends the score. "Retry the missed" is review: no XP.
  - [ ] Finish panel at round end. Main next step: the next group, as today.
  - [ ] Difficulty stays from the CEFR level.
- Design: panel inside the Practise view, same on phone and desktop.
- Step: W04.
- Done when: a round logs a score, and a retry of the misses logs nothing new.

## /linguistic/patterns — Pattern Drill
- Today: one sentence pattern with substitution drills. Code checks first, AI on request. It logs at the end.
- Code: `features/linguistic/patterns/components/PatternPage.tsx`, `DrillRound.tsx`, `actions/pattern.ts`.
- Loop: Practise.
- XP: today `session` per pattern and day. Change to `measured` with right out of total.
- Skill: switch and subskill yes, as a theme for the topic. No Practice/Test.
- Merge: none.
- Change:
  - [ ] Send the score when the drill ends. "Show answer" counts as not solved. "Drill again" is review: no XP.
  - [ ] Finish panel on the "Drill finished" card. "Next pattern" stays the main step.
  - [ ] Read `?topic=` into the topic box.
  - [ ] In Skill mode add the skill to `getPatternAction` and to its cache key.
- Design: Skill switch above the topic box. Panel in the drill card.
- Step: W04.
- Done when: a finished drill logs its score, and General mode sends no skill name.

## /linguistic/words — My Words
- Today: saved words come back for review. The person says "I knew it" or "Not yet". One `measured` entry per day is written on each answer.
- Code: `features/linguistic/words/components/ReviewRound.tsx`, `actions/words.ts`.
- Loop: Review.
- XP: `measured`, key `linguistic:words:<day>`, label `Word review`. It has no score now.
- Skill: no switch. No Practice/Test.
- Merge: none. It stays its own page.
- Change:
  - [ ] Log when the round ends, not on the first answer. Send knew out of total.
  - [ ] Proposed (open question 8): a round under 3 words is `session`, so one easy word cannot become the best result of the day.
  - [ ] Show the Finish panel at round end in `ReviewRound.tsx`. Keep "Review more". The copy of this round inside Today's Session shows no panel.
- Design: panel in the review column. On phone it is above the word list.
- Step: W04.
- Done when: a round gives one entry with a score, and Today's Session still shows only one panel.

## /linguistic/word-of-the-day — Word of the Day
- Today: one word a day, a box to write a sentence with AI feedback, and past words. Nothing reaches the log.
- Code: `features/linguistic/word-of-the-day/`, `actions/practice.ts`, `components/results/PracticeBox.tsx`.
- Loop: Learn.
- XP: getting the word gives none. A checked sentence gives `measured`: `correct` is good, `almost` partly, `try_again` tried. Key `linguistic:wotd:<hash of word>:<day>`.
- Skill: switch and subskill yes, as a theme for the word. No Practice/Test.
- Merge: G17, only if approved. Sentence would be a tab.
- Change:
  - [ ] Record in `wotdPracticeAction` after the feedback. Check the word against the stored words. The sentence is not saved.
  - [ ] A second check of the same word can improve the result, with fewer XP as a second try.
  - [ ] Finish panel under the feedback. Next step: "Review saved words".
  - [ ] In Skill mode include the skill in `settingsKey` (`lib/daily-store.ts`).
- Design: Skill switch beside the style choices. Panel below `PracticeBox`.
- Step: W04.
- Done when: reading the word gives 0, and writing a sentence gives XP once.

## /linguistic/sentence-of-the-day — Sentence of the Day
- Today: guess, study, then say it from memory. The check runs in the browser. "Mark as practised" saves the day. Nothing reaches the log.
- Code: `features/linguistic/sentence-of-the-day/`, `actions/practise.ts`, `components/results/RecallPractice.tsx`.
- Loop: Learn.
- XP: marked after a recall check gives `measured`, matched words out of total. Marked without a check gives `self`. Key `linguistic:sotd:<hash of sentence>`.
- Skill: switch and subskill yes, as a theme. No Practice/Test.
- Merge: G17, only if approved.
- Change:
  - [ ] Record in `markSentencePractisedAction`, once per sentence.
  - [ ] "Show the sentence" before checking counts as the answer shown.
  - [ ] Finish panel after marking.
  - [ ] Fix the note in `SentenceOfTheDayPage.tsx`. It says the active study subject is sent. The action does not send it. With the switch, say what the mode sends.
- Design: Skill switch beside the options. Panel in the recall step.
- Step: W04.
- Done when: one sentence gives at most one entry, and the note matches what is sent.

## /linguistic/roleplay — Roleplay Chat
- Today: chat with a character in the target language, with a coach note per line. Saved as sessions. Nothing reaches the log.
- Code: `features/linguistic/roleplay/components/pages/RoleplayPage.tsx`, `actions/chat.ts`.
- Loop: Practise.
- XP: none today. Add an end: `measured`, judged by a separate AI call. Key `linguistic:roleplay:<scene seed>:<day>`.
- Skill: switch and subskill yes. It changes the built or generated scene, not a running chat. No Practice/Test, a chat cannot be timed well.
- Merge: none.
- Change:
  - [ ] Add a "Finish conversation" button. It needs at least one line from the person.
  - [ ] A server action sends the saved chat to the judge (S04A) with 3 to 5 fixed rules. The per-line fluency score does not decide XP.
  - [ ] Finish panel with the reasons and "Judge again". Next step: the same scene harder.
  - [ ] Keep `?place=` and `?persona=`. Also accept `?topic=` as the scene hint.
  - [ ] Send the skill to `roleplayScenarioAction`. A mode change applies to the next scene.
- Design: button in the chat header actions. Panel below the chat on desktop. On phone it opens as a sheet, and the composer stays usable until then.
- Step: S04A first, then W04.
- Done when: talking alone gives 0, finishing gives one entry, and a second finish of the same scene adds none.

## /linguistic/roleplay/roles — Roleplay Roles: no change (it manages saved characters, is no training, and already links to Roleplay Chat)

## /linguistic/language-tester — Multiple-Choice Test
- Today: AI writes questions at a CEFR level. Checked in the browser. "Retry missed", score trail in the browser. Nothing reaches the log.
- Code: `features/linguistic/language-tester/components/pages/LanguageTesterPage.tsx`, `quiz/AssessmentQuiz.tsx`, `actions/assessment.ts`.
- Loop: Prove.
- XP: none today. Add `measured` on "Check answers". Key `linguistic:mcq:<set id>`, label `Language quiz`.
- Skill: switch and subskill yes. Practice/Test yes.
- Merge: G18, only if approved. Home of the group.
- Change:
  - [ ] Add a server action that records a finished set once.
  - [ ] "Retry missed" and "Start over" are review: no XP.
  - [ ] Practice mode: do not show the right answer at once after a miss. Offer "Try again (fewer XP)" or "Show the answer". Add a hint per question.
  - [ ] Test mode: server clock, times as for MCQs, new questions each time. Reuse `features/system/test-mode/`. The answer key must not reach the browser before sending.
  - [ ] Finish panel in place of the "Next step" box. Keep "Try next level". Read `?topic=` into the situation field.
- Design: the two switches above the form. Timer stays visible while scrolling. Panel above the questions.
- Step: W04.
- Done when: a test cannot be sent twice, and a reload keeps the time left.

## /linguistic/language-tester/fib — Fill in the Blank
- Today: type the missing word. Exact answers are marked in code, others by AI. Hint, first letter and show answer are free. Nothing reaches the log.
- Code: `components/pages/FibPage.tsx`, `quiz/FibQuiz.tsx`, `actions/fib.ts`.
- Loop: Prove.
- XP: none today. Add `measured` when every sentence is done. Key `linguistic:fib:<set id>`, label `Fill in the blank`.
- Skill: switch and subskill yes. Practice/Test yes.
- Merge: G18, only if approved.
- Change:
  - [ ] Write "Hint (fewer XP)" on the hint and first letter buttons. Each counts as one help. A typo or a second check counts as another try.
  - [ ] "Show the answer" follows the answer shown rule.
  - [ ] Test mode: no hints, one answer per gap, marking at the end, server clock.
  - [ ] "Retry missed" is review. Finish panel in `FibSummaryCard`. Read `?topic=`.
- Design: the summary card holds the panel. On phone the sticky bar keeps the count and timer.
- Step: W04.
- Done when: using a hint lowers the bonus, and test mode shows no help buttons.

## /linguistic/language-tester/challenge — Translation Challenge
- Today: translate one line, get a verdict and corrections, then improve or see the model answer. Nothing reaches the log.
- Code: `components/pages/TranslationChallengePage.tsx`, `results/TranslationChallengeResult.tsx`, `actions/challenge.ts`.
- Loop: Prove.
- XP: none today. Add `measured` on the check: `correct` good, `close` partly, `incorrect` tried. Key `linguistic:translation:<set id>`, label `Translation Challenge`.
- Skill: switch and subskill yes. Practice/Test yes, one line with a clock.
- Merge: G18, only if approved.
- Change:
  - [ ] Record inside `challengeCheckAction`. A better second check counts as a second try.
  - [ ] "Show the answer" before checking gives the answer shown value.
  - [ ] An empty or unrelated attempt gives 0.
  - [ ] Finish panel under the feedback. "Next challenge" stays the main step. Read `?topic=`.
- Design: panel below the verdict. Same order on phone and desktop.
- Step: W04.
- Done when: each challenge has at most one entry, and a better try raises it.

## /linguistic/language-profiles — Language Profiles: no change (settings page: no XP, no switch, no time beats)

## Redirects

- `/linguistic/language-tester/roleplay`: redirect to `/linguistic/roleplay`, no change.
- `/linguistic/translator`: redirect to the Language Helper agent, no change.
- `/linguistic/reply`: redirect to the Language Helper agent, no change.
- `/linguistic/politeness`: redirect to the Language Helper agent, no change.
- `/linguistic/rewriter`: redirect to the Writer agent, no change.
- `/linguistic/lesson`: redirect to the Language Tutor agent, no change.
- `/linguistic/story`: redirect to the Language Tutor agent, no change.
- `/linguistic/idioms`: redirect to the Language Explorer agent, no change.
- `/linguistic/culture`: redirect to the Language Explorer agent, no change.
- `/linguistic/word-family`: redirect to the Language Explorer agent, no change.
- `/linguistic/poet-engine`: redirect to the Language Explorer agent, no change.

Finished exercises with the Language Tutor agent are counted by step S11A, not here.

## Open questions

1. How does a language skill match the language pair? For example, the skill "Spanish" while the pair is French. Proposed: XP counts for the skill chosen by the switch, and the app warns when the names differ.
2. Is the CEFR to difficulty map above right?
3. Should the skill switch be limited to the apps marked yes? `loop.ts` (S04) decides.
4. Snap: unscored as proposed, or keep 20 XP?
5. Apps without a switch count for the active skill when its main area is Language. Is that right when the skill is another language?
6. Which of these apps test a subskill and move its stage? Proposed: only the three language tests.
7. W04 adds Test mode where `loop.ts` says so. Should it list Fill in the Blank and Translation Challenge, and with which time limits?
8. Should a word review round under 3 words count as `session` (no score)?
