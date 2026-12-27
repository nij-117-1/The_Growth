# App and agent catalogue review: By skill

Review of the **By skill** dashboard: the skill board and its "Add app", "Add agent", "Starter packs" and "Ask app manager" controls.

## Summary

- **Add app** offers **132 apps** in 11 categories, with the Mindset Coach switched on. With it off, Motivation is also offered (133). The last review counted 172.
- The code defines **30 built-in agents**. **Add agent** lists only those switched on for the skill, plus your own, shared and remote agents.
- The most urgent problems are on the board itself, not in the number of cards (section 1).
- If every verdict below is carried out, **60 app cards** remain.

| Category | Apps now | Keep | Merge | Agent |
|---|---|---|---|---|
| Think | 15 | 5 | 10 | 0 |
| Communicate | 11 | 5 | 5 | 1 |
| Language | 14 | 9 | 3 | 2 |
| Create | 14 | 4 | 10 | 0 |
| Learn | 15 | 5 | 2 | 8 |
| Remember | 6 | 2 | 3 | 1 |
| Test yourself | 9 | 4 | 2 | 3 |
| Wellbeing | 16 | 5 | 9 | 2 |
| Work and money | 10 | 5 | 5 | 0 |
| Organise | 13 | 11 | 2 | 0 |
| Utilities | 9 | 5 | 2 | 2 |
| **Total** | **132** | **60** | **53** | **19** |

**Basis:** the catalogue code run against the stored page list (the built-in default list gives the same result), and a reading of the By skill code. I did not open the screens. Verdicts for individual apps mostly carry over from the last review, so check an app's fields and saved history before merging or converting it.

## 1. Fix first on the By skill board

In order of importance.

1. **A converted app cannot be found while its agent is off.** Translator, Reply Helper, Rewriter, Social Posts and the other converted apps are gone from Add app. Add agent lists only switched-on agents, so someone searching "translator" may find nothing that does the job. *Fix:* list every built-in agent in Add agent, switch it on when added (starter packs already do this), and let search match the old app names.
2. **A saved card can look permanently lost.** If a board saved a converted app and the agent is off, the board says "saved item is no longer available" and offers **Remove**. Switching the agent on would bring it back. *Fix:* name the agent and offer to switch it on.
3. **Sidebar focus hides Language settings.** After an app is opened from a board, the sidebar lists only that board's apps. Language settings is not an app, so it cannot be added and disappears. *Fix:* always keep set-up links.
4. **Sidebar focus ignores folded tabs.** A board that saved only Roles, Saved revision sets, RSS Feed Manager or a Motivation tab shows the parent card, but the focus filter compares the old path. *Fix:* apply the same key mapping the board uses.
5. **"Add all shown" works against focus.** One tap can put all 132 apps on a board that says "Pick only what helps with this skill". *Suggestion:* offer it only after a search or category filter.

Items 1 to 4 come from reading the code and have not been reproduced in the running app.

## 2. Starter packs

The pack tests pass: every app and agent in a pack exists. Gaps worth closing:

| Pack | Suggestion | Why |
|---|---|---|
| Language | Add Language Explorer and Sounds & Script | Idioms, culture, word family and poems moved to Explorer, and the pack does not include it. |
| Physical and sport | Add Boxing Coach for boxing and martial arts skills | A boxing skill is offered no boxing app. |
| Communication | Add Negotiation | The pack's own skill-name matching includes "negotiation". |

## 3. Already done

- Menus, management screens and redirect pages are not offered as apps.
- Tabs are folded into their parent card (`FOLDED_APPS`), and searching a tab's name finds the parent.
- Overviews and history pages (My Path, My Growth, Mind Gym home, progress, Sessions) are not offered (`HIDDEN_APPS`).
- Cards are grouped by purpose (`APP_CATEGORIES`), then by Start here, Learn, Practise, Check and Tools.
- Text-only language, writing and prompt tools became agents. A saved card shows the agent while it is on.
- Motivation maps to Mindset Coach. Its pages stay for their quote and reflection history.

## 4. When to convert, merge or keep

**Convert to an agent** when the app is "type something, read an AI answer, maybe follow up".

**Keep as an app** when it has any of these:

- Camera, microphone, timer, audio or a game screen.
- Structured records you come back to.
- Scoring with a saved history and progress over time.
- A promise that the data is not sent to AI (for example Emotion Check-in).

**Merge** only into a card that By skill still offers. The last review merged several apps into My Path and My Growth, which are now hidden, so those apps are marked Keep here.

## 5. Next merges, by value

1. **Conversation Arena:** Negotiation, Debate, Executive EQ, Hard conversation and Everyday Conversations. Five cards that all rehearse a conversation.
2. **Feeling Exercises:** fold in the calm-down and check-in cards, mostly under Wellbeing.
3. **Craft Studios:** fold in the seven single tools under Create.
4. **Memory:** Question Bank and Memory Quiz into Spaced Revision; Memory palace into Memory Drills.
5. **Decision Arena:** Simulator, Battleground, Foresight and Decision journal.
6. **Question Practice and Brain Teasers:** MCQs, Theoretical and Grader; Puzzles, Riddles and Guess Game.

Names that are easy to confuse on a board: Promises and Promise Land; Tasks and Learning Tasks (separate stores, and every board already has a Tasks box); Daily Task, Topic of the Day and Daily session.

## 6. Agents

| Now | Becomes | Why |
|---|---|---|
| Tutor, Explainer, Feynman, Socratic, Conceptual Bridge | **Tutor** | Tutor's instructions already cover several ways to explain. |
| Writer, Writing Assistant | **Writer** (canvas optional) | Same job: draft and rewrite text. |
| Study Planner, Topic Scout | **Study Planner** | "What to learn next" is part of planning. |

That takes 30 built-in agents to **24**. A new Nutrition Coach for Nutrition and Ingredients makes 25.

Rename **Skill Coach** (for example to "Skill Map Coach"). Every board also has its own coach panel, so the two are easy to confuse.

## 7. Before you change anything

- **Image upload:** reported as available in Agent Builder, so photo apps are no longer marked as blocked. I did not find it in this checkout (the chat box has no attach control), so test a photo in agent chat before converting one.
- **Saved history:** an agent chat does not read an app's old sessions. Keep the old history readable.
- **Scores:** agent chat does not save scores. Do not convert scored practice without adding that.
- **Skill boards:** boards store `app:<path>`. Add every removed path to `REPLACED_BY_AGENT` or `FOLDED_APPS`.
- **Starter packs:** update `starter-packs.ts` and run its test after removing any app or agent.
- **Old links, pins and search:** add redirects.
- **Agent ids:** saved chats and memory depend on them. Hide a merged agent and move its users; do not delete it.

## 8. Suggested order

1. Fix the board problems in section 1.
2. Update the starter packs.
3. Merge the explaining agents into Tutor.
4. Convert the remaining text-only apps whose agents already exist.
5. Build the merged pages, one at a time.
6. Test image upload in agent chat, then convert the photo apps: Snap, Solve an MCQ, Vision Converter, Nutrition and Ingredients.

## Appendix: every app, as By skill shows it

"Goes to" names the merged page or agent. "(hub)" marks the card the others merge into.

### Think (15)

| App | Group | Path | Verdict | Goes to |
|---|---|---|---|---|
| Think Drills | Start here | `/gym/think` | Keep | Think Drills (hub) |
| Puzzles | Start here | `/practice/puzzle` | Keep | Brain Teasers (hub) |
| Bias Trainer | Start here | `/gym/think/bias` | Merge | Think Drills |
| Maths track | Learn | `/gym/think/maths` | Merge | Think Drills |
| Daily session | Practise | `/gym/session` | Keep |  |
| Riddles | Practise | `/practice/riddle` | Merge | Brain Teasers |
| Codebreaker | Practise | `/gym/think/codes` | Keep | Codebreaker (hub) |
| Signal Desk | Practise | `/gym/think/codes/signals` | Merge | Codebreaker |
| Observation | Practise | `/practice/observation-trainer` | Merge | Photo Coach |
| Foresight | Practise | `/practice/foresight-trainer` | Merge | Decision Arena |
| Battleground | Practise | `/practice/battleground` | Merge | Decision Arena |
| Simulator | Practise | `/practice/simulator` | Keep | Decision Arena (hub) |
| Guess Game | Practise | `/practice/guess-game` | Merge | Brain Teasers |
| Focus session | Practise | `/gym/think/focus-session` | Merge | Think Drills |
| Decision journal | Tools | `/gym/think/decisions` | Merge | Decision Arena |

### Communicate (11)

| App | Group | Path | Verdict | Goes to |
|---|---|---|---|---|
| Say It Straight | Start here | `/communicate/clarity-trainer` | Merge | Speaking |
| Extempore | Start here | `/communicate/extempore` | Keep | Speaking (hub) |
| Hard conversation | Start here | `/communicate/hard-talk` | Merge | Conversation Arena |
| Confidence | Practise | `/communicate/confidence-builder` | Keep |  |
| Debate | Practise | `/communicate/debate` | Merge | Conversation Arena |
| Negotiation | Practise | `/communicate/negotiation` | Keep | Conversation Arena (hub) |
| Executive EQ | Practise | `/communicate/executive-eq` | Merge | Conversation Arena |
| Joke Coach | Practise | `/communicate/joke-coach` | Agent | Writing Assistant |
| Everyday Conversations | Practise | `/communicate/everyday-talk` | Merge | Conversation Arena |
| Real situations | Practise | `/communicate/real-situations` | Keep |  |
| Chat rooms | Practise | `/communicate/chat-rooms` | Keep |  |

### Language (14)

| App | Group | Path | Verdict | Goes to |
|---|---|---|---|---|
| Daily Language Lesson | Start here | `/linguistic/today` | Keep | Language Today (hub) |
| My Words | Start here | `/linguistic/words` | Keep | My Words (hub) |
| Everyday Phrases | Start here | `/linguistic/everyday` | Keep | Everyday Phrases (hub) |
| Sounds & Script | Learn | `/linguistic/sounds` | Keep | Sounds & Script (hub) |
| Sentence Patterns | Learn | `/linguistic/patterns` | Keep |  |
| Word of the Day | Learn | `/linguistic/word-of-the-day` | Keep |  |
| Sentence of the Day | Learn | `/linguistic/sentence-of-the-day` | Keep |  |
| Snap | Learn | `/linguistic/snap` | Agent | Language Tutor |
| Numbers by Ear | Practise | `/linguistic/numbers` | Keep |  |
| Overheard | Practise | `/linguistic/overheard` | Merge | Everyday Phrases |
| Language Roleplay | Practise | `/linguistic/roleplay` | Agent | Language Tutor |
| Language Quiz | Check | `/linguistic/language-tester` | Keep | Language Practice (hub) |
| Fill in the Blank | Check | `/linguistic/language-tester/fib` | Merge | Language Practice |
| Translation Challenge | Check | `/linguistic/language-tester/challenge` | Merge | Language Practice |

### Create (14)

| App | Group | Path | Verdict | Goes to |
|---|---|---|---|---|
| Creative Exercises | Start here | `/gym/create` | Keep | Creative Exercises (hub) |
| Idea Gym | Start here | `/gym/create/idea-gym` | Merge | Creative Exercises |
| Craft Studios | Start here | `/gym/studio` | Keep | Craft Studios (hub) |
| Idea Mixer | Practise | `/gym/create/mixer` | Merge | Creative Exercises |
| Story Sayer | Practise | `/learning/story-sayer` | Merge | Course Builder |
| Daily Task | Practise | `/practice/daily-task` | Keep |  |
| Figure drawing timer | Practise | `/gym/studio/figure-timer` | Merge | Craft Studios |
| Colour trainer | Practise | `/gym/studio/colour-trainer` | Merge | Craft Studios |
| Ear trainer | Practise | `/gym/studio/ear-trainer` | Merge | Craft Studios |
| Rhythm trainer | Practise | `/gym/studio/rhythm-trainer` | Merge | Craft Studios |
| Visual Feedback | Check | `/practice/visual-feedback` | Keep | Photo Coach (hub) |
| Metronome | Tools | `/gym/studio/metronome` | Merge | Craft Studios |
| Chord and tune player | Tools | `/gym/studio/chord-player` | Merge | Craft Studios |
| Record and listen | Tools | `/gym/studio/recorder` | Merge | Craft Studios |

### Learn (15)

| App | Group | Path | Verdict | Goes to |
|---|---|---|---|---|
| Study Plan | Start here | `/learning/roadmap` | Keep | Learning Plan (hub) |
| Adaptive Tutor | Start here | `/learning/adaptive-tutor` | Agent | Tutor |
| Key Points | Start here | `/learning/key-points` | Agent | Tutor |
| Course Builder | Learn | `/learning/course-builder` | Keep | Course Builder (hub) |
| Maps & Skills | Learn | `/learning/knowledge-map` | Keep | Skill Map (hub) |
| How to Be 1% | Learn | `/learning/how-to-be-1-percent` | Agent | Study Planner |
| Topic of the Day | Learn | `/learning/topic-of-the-day` | Keep |  |
| Resources | Learn | `/learning/resource-suggestor` | Agent | Study Planner |
| Trends | Learn | `/learning/trends` | Agent | Researcher |
| arXiv | Learn | `/learning/arxiv` | Agent | Researcher |
| Margin Reader | Learn | `/reader` | Keep |  |
| Next Topics | Tools | `/learning/topic-suggestions` | Agent | Topic Scout |
| 80/20 Topics | Tools | `/learning/pareto-topics` | Agent | Topic Scout |
| Learning Tasks | Tools | `/learning/tasks` | Merge | Tasks |
| Milestones | Tools | `/learning/milestones` | Merge | Skill Map |

### Remember (6)

| App | Group | Path | Verdict | Goes to |
|---|---|---|---|---|
| Spaced Revision | Start here | `/learning/memory-revision` | Keep | Memory (hub) |
| Memory Drills | Start here | `/gym/memory` | Keep | Memory Drills (hub) |
| Memory palace | Start here | `/gym/memory/palace` | Merge | Memory Drills |
| Create mnemonics | Practise | `/learning/memory-helper` | Agent | Memory Coach |
| Question Bank | Practise | `/learning/memory-questions` | Merge | Memory |
| Memory Quiz | Check | `/learning/memory-quiz` | Merge | Memory |

### Test yourself (9)

| App | Group | Path | Verdict | Goes to |
|---|---|---|---|---|
| MCQs | Start here | `/practice/mcq` | Keep | Question Practice (hub) |
| Performance Grader | Start here | `/practice/grader` | Merge | Question Practice |
| Mastery | Start here | `/path/mastery` | Keep |  |
| Theoretical | Practise | `/practice/theoretical` | Merge | Question Practice |
| Challenges | Practise | `/learning/challenges` | Agent | Project Mentor |
| Brain Check-in | Check | `/gym/check` | Keep |  |
| Scoreboard | Check | `/path/scores` | Keep |  |
| Expert Answer | Tools | `/practice/expert-answer` | Agent | Tutor |
| Solve an MCQ | Tools | `/practice/solve-mcq` | Agent | Quiz Master |

### Wellbeing (16)

| App | Group | Path | Verdict | Goes to |
|---|---|---|---|---|
| Feeling Exercises | Start here | `/gym/feel` | Keep | Feeling Exercises (hub) |
| Stressed now | Start here | `/gym/feel/stress` | Merge | Feeling Exercises |
| Body Basics | Start here | `/body` | Keep | Body (hub) |
| Pause and Reframe | Practise | `/gym/feel/pause` | Merge | Feeling Exercises |
| Wait ten minutes | Practise | `/gym/feel/wait` | Merge | Feeling Exercises |
| Bounce back | Practise | `/gym/feel/bounce-back` | Merge | Feeling Exercises |
| Sleep | Practise | `/body/sleep` | Merge | Body |
| Exercise Timers | Practise | `/body/timer` | Merge | Body |
| Boxing Coach | Practise | `/practice/martial-arts` | Keep |  |
| Emotion Check-in | Check | `/gym/feel/check-in` | Merge | Feeling Exercises |
| Feeling patterns | Check | `/gym/feel/patterns` | Merge | Feeling Exercises |
| Body and recovery | Check | `/path/recovery` | Merge | Body |
| Food Diary | Tools | `/tools/food-diary` | Keep | Food (hub) |
| Nutrition | Tools | `/tools/nutrition` | Agent | new Nutrition Coach |
| Ingredients | Tools | `/tools/ingredients` | Agent | new Nutrition Coach |
| Recipes | Tools | `/tools/recipe-finder` | Keep | Recipes (hub) |

### Work and money (10)

| App | Group | Path | Verdict | Goes to |
|---|---|---|---|---|
| Job board | Start here | `/career` | Keep | Career (hub) |
| CV Builder | Start here | `/career/cv` | Merge | Career |
| Money First Step | Start here | `/money` | Keep | Money (hub) |
| Choose a skill | Learn | `/career/choose` | Merge | Career |
| Money Practice Month | Learn | `/money/practice` | Merge | Money |
| Interview | Practise | `/practice/interview` | Keep |  |
| Project Recommender | Practise | `/learning/projects` | Keep | Projects (hub) |
| Budget | Tools | `/money/budget` | Merge | Money |
| Money Calculators | Tools | `/money/calculators` | Merge | Money |
| Get known | Tools | `/path/known` | Keep |  |

### Organise (13)

| App | Group | Path | Verdict | Goes to |
|---|---|---|---|---|
| Tasks | Start here | `/tasks` | Keep | Tasks (hub) |
| Daily Schedule | Start here | `/tasks/daily-schedule` | Keep | Routines (hub) |
| Notes | Start here | `/notes` | Keep | Notes (hub) |
| Weekly Review | Check | `/growth/review` | Keep |  |
| Activity log | Check | `/growth/log` | Keep |  |
| Reminders | Tools | `/tasks/reminders` | Merge | Routines |
| Counter & Countdown | Tools | `/tasks/counters` | Merge | Routines |
| Promise Land | Tools | `/tasks/promise-land` | Keep |  |
| Promises | Tools | `/people/promises` | Keep |  |
| Practice Log | Tools | `/practice/practice-log` | Keep |  |
| Path map | Tools | `/path/map` | Keep |  |
| Coach circle | Tools | `/path/coach` | Keep |  |
| Trip checklist | Tools | `/tools/trip-checklist` | Keep | Checklists and Logs (hub) |

### Utilities (9)

| App | Group | Path | Verdict | Goes to |
|---|---|---|---|---|
| Web Search | Start here | `/utilities/web-search` | Keep |  |
| Diagram | Start here | `/utilities/diagram` | Keep | Studio Editors (hub) |
| Vision Converter | Start here | `/utilities/vision` | Agent | Notes Assistant |
| Charts | Tools | `/utilities/charts` | Merge | Studio Editors |
| Markdown Viewer | Tools | `/utilities/markdown-viewer` | Merge | Notes |
| Live Transcription | Tools | `/utilities/live-transcription` | Keep |  |
| Text to Speech | Tools | `/utilities/text-to-speech` | Keep |  |
| AI Detector | Tools | `/utilities/ai-detector` | Agent | Writing Assistant |
| RSS Reader | Tools | `/utilities/rss/viewer` | Keep | News Reader (hub) |
