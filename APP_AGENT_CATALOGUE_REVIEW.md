# App and agent catalogue review

Review of the "Add apps and agents" catalogue on the By skill dashboard.

## Summary

- The dashboard lists **172 app cards**. It listed 193 before the cleanup in section 1.
- The code defines **24 prebuilt agents**, plus one coach per skill and your own and shared agents. The catalogue shows only the agents that are switched on.
- **76 cards** can be folded into another app as a tab or mode.
- **38 cards** can become agents now, and **5 more** once agent chat accepts images.
- That leaves **53 app cards**.

| Verdict | Cards |
|---|---|
| Keep (many as the hub others merge into) | 53 |
| Merge into another app or page | 76 |
| Convert to agent | 38 |
| Convert to agent after image upload | 5 |
| **Total** | **172** |

**Basis:** the live catalogue built from the stored page list, each card's description, and a code scan of each route (AI use, saved data, camera, microphone, timers). I did not open every screen, so check the fields and saved history of an app before merging or converting it.

## 1. Done: 21 non-app cards removed

- **5 dead Explain cards** (`/learning/explainer...`), which only redirected to agents.
- **4 agent cards listed as apps** (Explain, Feynman, Socratic, Bridge). Add these from the agent tab.
- **3 redirects:** Chat, RSS Feed, Brain Dump & Notes.
- **9 management screens:** the seven Agent Builder pages, Chat agents and Language Profiles.

What changed:

- The catalogue excludes all 21 (`isApp` in `webui/src/features/skill-workspace/lib/catalog.ts`). The pages still work.
- Entries already saved on a skill board are hidden, not deleted.
- The 12 that were in Admin > Page Manager are deleted from the stored page list and, where present, from the built-in defaults. A backup of the old list is `db.json.bak-before-catalogue-cleanup` in the data folder.
- Search descriptions that came from those rows moved to `page-descriptions.ts`.

## 2. When to convert an app into an agent

**Convert** when the app is "type something, read an AI answer, maybe follow up". An agent does this with one chat, plus starters for the old form presets.

**Keep as an app** when it has any of these:

- Camera, microphone, timer, audio or a game screen.
- Structured records you come back to (tasks, budget, sleep, logs, mastery).
- Scoring with a saved history and progress over time.
- A promise that the data is not sent to AI (for example Emotion Check-in).

## 3. Merges, by priority

1. **Language (25 cards to 5 plus Language Tutor).** Keep Today, My Words, Real Places, Listen and Sounds, and Language Practice. Ten single-purpose tools (translator, rewriter, idioms, word family, poet, politeness, culture, reply, lesson, roleplay) become Language Tutor requests, with saved roles as a tutor setting. Snap follows after image upload.
2. **Practice arenas.** Negotiation, Debate, Executive EQ, Hard conversation and Everyday Conversations are all "rehearse a conversation, get scored": one **Conversation Arena** with a scenario type.
3. **Decisions.** Simulator, Battleground, Foresight and Decision journal: one **Decision Arena**. Simulator already reuses a Battleground component.
4. **Questions and puzzles.** MCQs, Theoretical and Grader become **Question Practice**. Puzzle, Riddle and Guess Game become **Brain Teasers**.
5. **Memory.** Memory, Question Bank, Memory Quiz and Saved sets become tabs of one **Memory** page.
6. **Path, Growth, Body, Money, Career.** Show one card per area. The sub-pages are already one workflow each.
7. **Mind Gym.** Show the hubs (Create, Feel, Think, Memory, Studio), not every exercise.

**Possible overlaps to decide, not counted above:** Tasks and Learning Tasks use separate stores; My Progress (Mind Gym), My Growth and Activity log all report progress; Daily Task, Topic of the Day and Daily Session each offer "one thing for today".

## 4. Agents

### Merge

| Now | Becomes | Why |
|---|---|---|
| Tutor, Explainer, Feynman, Socratic, Conceptual Bridge | **Tutor** with modes: explain, simple, questions only, analogy | All explain a topic; only the style differs. Tutor already explains anything. |
| Writer, Writing Assistant | **Writer** (canvas optional) | Same job: draft and rewrite text. |
| Study Planner, Topic Scout | **Study Planner** | "What to learn next" is part of planning. |

### Keep

Assistant, Skill Coach, Memory Coach, Project Mentor, Task Manager, Habit and Routine Coach, Growth Coach, Notes Assistant, Researcher, Reading Companion, Interview Coach, Sparring Partner, Quiz Master, Language Tutor, Prompt Engineer.

- **Rename Skill Coach** (for example "Skill Map Coach"). It is easy to confuse with the per-skill coaches.
- Task Manager, Habit Coach and Growth Coach overlap on "plan my day". They could become one later, but their tools differ, so I would leave them.

### Add

- **Mindset Coach:** takes the three Motivation cards.
- **Nutrition Coach:** takes Nutrition and Ingredients, after image upload exists.

Result: 24 prebuilt agents, minus 6 merged, plus 2 new, is **20**.

## 4a. Linguistic: next round (built)

Checked against the rule in section 2: text in, AI text out, no saved records or audio.

| App | Verdict | Plan |
|---|---|---|
| Culture Guide | Agent | Merge into **Language Explorer** (mode: culture of a place or occasion) |
| Word Family | Agent | Merge into **Language Explorer** (mode: word family) |
| Poet Engine | Agent | Merge into **Language Explorer** (mode: poem from a word, with a style) |
| Idioms (generate and check a sentence) | Agent, after the saved list moves | Merge into **Language Explorer** (mode: idiom); the saved list stays in the app until it moves |
| Story Time | Agent | Own agent with a form (place, level) and a saved-words read tool; the quiz uses show_quiz |
| Overheard | Merge | Into Real Places, later (it is a listening quiz) |
| Roleplay roles | Merge | Into Language Tutor as chat settings (larger change, later) |
| Patterns | Keep for now | Interactive drill |
| Sounds, Numbers, Today, Language Tester, Real Places, My Words, Word and Sentence of the Day | Keep | Audio, scoring, saved records or daily picks |
| Snap | Later | Needs image upload in agent chat |

Result: four language apps become one agent (Language Explorer) and one agent (Story Time). The old pages redirect to them.

## 5. Before you change anything

- **Image upload:** I found none in agent chat, so photo apps cannot move yet.
- **Saved history:** an agent chat does not read an app's old sessions. Keep the old history readable.
- **Scores:** agent chat does not save scores (Interview Coach says so itself). Do not convert scored practice without adding that.
- **Skill boards:** boards store `app:<path>`. A removed card disappears from them silently, so map old keys to the new app or agent.
- **Old links, pins and search:** add redirects, as was done for the Explain apps.
- **Agent ids:** saved chats and memory depend on them. Hide a merged agent and move its users; do not just delete it.

## 6. Suggested order

1. ~~Remove the 21 non-app cards.~~ Done.

Merged: **Prompt Refiner** into Prompt Engineer (a "What do you need?" dropdown: write new or improve; the rough prompt is a form field), and **Message Refiner** into Writing Assistant (a start form with message, tone, audience and goal). Both pages were removed from the Tools menu, the Writing group, the Page Manager list and the built-in defaults; their links redirect to the agent.

Agents can now ask a start form. These apps are replaced by agents and removed from the Tools menu, the Tools hub, the Page Manager list and the built-in defaults: **Social Posts** (card agent), **Creative Assets** (card agent) and **Prompt Generator** (Prompt Engineer, with a canvas and a form). Their old links redirect to the agent. Saved results stay on disk. A skill board that saved one shows the agent instead, while that agent is switched on (`REPLACED_BY_AGENT` in `skill-workspace/lib/catalog.ts`). The **Motivation** cards map to a new Mindset Coach, but the Motivation pages stay for now, because they keep quote and reflection history. The other conversions are not done.
2. Show one card per area for sub-pages, without moving any code.
3. Convert the text-only tools, starting with prompt and writing tools, whose agents already exist.
4. Merge the agents.
5. Build the merged hubs, one at a time.
6. Add image upload to agent chat, then convert the photo tools.

## Appendix: every app card

### Chat (1)

| App | Path | Verdict | Goes to |
|---|---|---|---|
| Chat rooms | `/chat/rooms` | Keep |  |

### Learning (34)

| App | Path | Verdict | Goes to |
|---|---|---|---|
| Adaptive Tutor | `/learning/adaptive-tutor` | Agent | Tutor |
| Prompt Templates | `/learning/adaptive-tutor?tool=prompts` | Merge | Agent Builder > Prompt Studio |
| arXiv | `/learning/arxiv` | Agent | Researcher |
| Challenges | `/learning/challenges` | Agent | Project Mentor |
| Course Builder | `/learning/course-builder` | Keep | Course Builder (hub) |
| How to Be 1% | `/learning/how-to-be-1-percent` | Agent | Study Planner |
| Key Points | `/learning/key-points` | Agent | Tutor |
| Maps & Skills | `/learning/knowledge-map` | Keep | Skill Map (hub) |
| Skill Architect | `/learning/knowledge-map?tool=skills` | Merge | Skill Map |
| Create mnemonics | `/learning/memory-helper` | Agent | Memory Coach |
| Question Bank | `/learning/memory-questions` | Merge | Memory |
| Memory Quiz | `/learning/memory-quiz` | Merge | Memory |
| Memory | `/learning/memory-revision` | Keep | Memory (hub) |
| Saved revision sets | `/learning/memory-revision/sets` | Merge | Memory |
| Milestones | `/learning/milestones` | Merge | Skill Map |
| Motivation | `/learning/motivation` | Agent | new Mindset Coach |
| Motivational Quote | `/learning/motivation/quote` | Agent | new Mindset Coach |
| Reflection Journal | `/learning/motivation/reflect` | Agent | new Mindset Coach |
| 80/20 Topics | `/learning/pareto-topics` | Agent | Topic Scout |
| Projects | `/learning/projects` | Keep | Projects (hub) |
| Project Blueprint | `/learning/projects?tool=blueprint` | Agent | Project Mentor |
| Project Suggestions | `/learning/projects?tool=ideas` | Agent | Project Mentor |
| Resources | `/learning/resource-suggestor` | Agent | Study Planner |
| Plan | `/learning/roadmap` | Keep | Learning Plan (hub) |
| Daily Study Plan | `/learning/roadmap?tool=daily-plan` | Agent | Study Planner |
| What To Do Now | `/learning/roadmap?tool=now` | Agent | Study Planner |
| Sessions | `/learning/sessions` | Merge | Activity log / History |
| Story Sayer | `/learning/story-sayer` | Merge | Course Builder |
| Tasks | `/learning/tasks` | Merge | Tasks (app) |
| Guide Tasks | `/learning/tasks?tool=guide` | Agent | Study Planner |
| Topic of the Day | `/learning/topic-of-the-day` | Keep |  |
| Next Topics | `/learning/topic-suggestions` | Agent | Topic Scout |
| Break down a topic | `/learning/topic-suggestions?tool=subtopics` | Agent | Topic Scout |
| Trends | `/learning/trends` | Agent | Researcher |

### Linguistic (25)

| App | Path | Verdict | Goes to |
|---|---|---|---|
| Culture | `/linguistic/culture` | Merged: agent | Language Explorer |
| Everyday Life | `/linguistic/everyday` | Keep | Real Places (hub) |
| Idioms | `/linguistic/idioms` | Merged: agent (saved idioms are in My Words) | Language Explorer |
| MCQ Test | `/linguistic/language-tester` | Keep | Language Practice (hub) |
| Challenge | `/linguistic/language-tester/challenge` | Merge | Language Practice |
| Fill in the Blank | `/linguistic/language-tester/fib` | Merge | Language Practice |
| Lesson Tutor | `/linguistic/lesson` | Merged: form (topic and level) | Language Tutor |
| Numbers | `/linguistic/numbers` | Merge | Listen and Sounds |
| Overheard | `/linguistic/overheard` | Merge | Real Places |
| Patterns | `/linguistic/patterns` | Merge | Language Practice |
| Poet Engine | `/linguistic/poet-engine` | Merged: agent | Language Explorer |
| Politeness | `/linguistic/politeness` | Merged: form | Language Helper |
| Reply Helper | `/linguistic/reply` | Merged: form | Language Helper |
| Rewriter | `/linguistic/rewriter` | Merged: form (text, goal, tone) | Writer |
| Chat | `/linguistic/roleplay` | Agent | Language Tutor |
| Roles | `/linguistic/roleplay/roles` | Merge | Language Tutor roleplay settings |
| Sentence of the Day | `/linguistic/sentence-of-the-day` | Merge | My Words (daily discovery tab) |
| Snap | `/linguistic/snap` | Agent after image upload | Language Tutor |
| Sounds & Script | `/linguistic/sounds` | Keep | Listen and Sounds (hub) |
| Story | `/linguistic/story` | Merged: agent (uses saved words) | Story Time |
| Today | `/linguistic/today` | Keep | Language Today (hub) |
| Translator | `/linguistic/translator` | Merged: form | Language Helper |
| Word Family | `/linguistic/word-family` | Merged: agent | Language Explorer |
| Word of the Day | `/linguistic/word-of-the-day` | Merge | My Words (daily discovery tab) |
| My Words | `/linguistic/words` | Keep | My Words (hub) |

### Margin (1)

| App | Path | Verdict | Goes to |
|---|---|---|---|
| Margin | `/reader` | Keep |  |

### Mind Gym (31)

| App | Path | Verdict | Goes to |
|---|---|---|---|
| Mind Gym | `/gym` | Keep |  |
| Check-in | `/gym/check` | Keep |  |
| Create | `/gym/create` | Keep |  |
| Idea Gym | `/gym/create/idea-gym` | Merge | Create |
| Idea Mixer | `/gym/create/mixer` | Merge | Create |
| Feel | `/gym/feel` | Keep |  |
| Bounce back | `/gym/feel/bounce-back` | Merge | Feel: Calm down |
| Emotion Check-in | `/gym/feel/check-in` | Merge | Feel: Check-in |
| Feeling patterns | `/gym/feel/patterns` | Merge | Feel: Check-in |
| Pause and Reframe | `/gym/feel/pause` | Merge | Feel: Calm down |
| Stressed now | `/gym/feel/stress` | Merge | Feel: Calm down |
| Everyday Conversations | `/gym/feel/talk` | Merge | Conversation Arena |
| Wait ten minutes | `/gym/feel/wait` | Merge | Feel: Calm down |
| Memory | `/gym/memory` | Keep |  |
| Memory palace | `/gym/memory/palace` | Merge | Memory (Mind Gym) |
| My progress | `/gym/progress` | Keep | My progress (hub) |
| Daily session | `/gym/session` | Keep |  |
| Studio | `/gym/studio` | Keep |  |
| Chord and tune player | `/gym/studio/chord-player` | Merge | Studio: Music |
| Colour trainer | `/gym/studio/colour-trainer` | Merge | Studio: Art |
| Ear trainer | `/gym/studio/ear-trainer` | Merge | Studio: Music |
| Figure drawing timer | `/gym/studio/figure-timer` | Merge | Studio: Art |
| Metronome | `/gym/studio/metronome` | Merge | Studio: Music |
| Record and listen | `/gym/studio/recorder` | Merge | Studio: Music |
| Rhythm trainer | `/gym/studio/rhythm-trainer` | Merge | Studio: Music |
| Think | `/gym/think` | Keep |  |
| Bias Trainer | `/gym/think/bias` | Merge | Think |
| Decision journal | `/gym/think/decisions` | Merge | Decision Arena |
| Focus session | `/gym/think/focus-session` | Merge | Think |
| Maths track | `/gym/think/maths` | Merge | Think |
| My work | `/gym/work` | Merge | My progress (one page) |

### My Growth (3)

| App | Path | Verdict | Goes to |
|---|---|---|---|
| My Growth | `/growth` | Keep | My Growth (hub) |
| Activity log | `/growth/log` | Merge | My Growth tabs |
| Weekly Review | `/growth/review` | Merge | My Growth tabs |

### My Path (9)

| App | Path | Verdict | Goes to |
|---|---|---|---|
| My Path | `/path` | Keep | My Path (hub) |
| Coach circle | `/path/coach` | Merge | My Path: People |
| Get known | `/path/known` | Merge | My Path: People |
| Path map | `/path/map` | Merge | My Path |
| Mastery | `/path/mastery` | Merge | My Path |
| Body and recovery | `/path/recovery` | Merge | Body |
| Scoreboard | `/path/scores` | Merge | My Path |
| Real situations | `/path/situations` | Merge | My Path |
| My goal | `/start` | Merge | My Path |

### My Skills (13)

| App | Path | Verdict | Goes to |
|---|---|---|---|
| Body | `/body` | Keep | Body (hub) |
| Sleep | `/body/sleep` | Merge | Body |
| Timers | `/body/timer` | Merge | Body |
| Job board | `/career` | Keep | Career (hub) |
| Choose a skill | `/career/choose` | Merge | Career |
| CV | `/career/cv` | Merge | Career |
| Money | `/money` | Keep | Money (hub) |
| Budget | `/money/budget` | Merge | Money |
| Calculators | `/money/calculators` | Merge | Money |
| Practice month | `/money/practice` | Merge | Money |
| Hard conversation | `/people/hard-talk` | Merge | Conversation Arena |
| Promises | `/people/promises` | Keep |  |
| My Skills | `/skills` | Keep |  |

### Notes (1)

| App | Path | Verdict | Goes to |
|---|---|---|---|
| Notes | `/notes` | Keep |  |

### Practice (24)

| App | Path | Verdict | Goes to |
|---|---|---|---|
| Battleground | `/practice/battleground` | Merge | Decision Arena |
| Say It Straight | `/practice/clarity-trainer` | Merge | Speaking |
| Confidence | `/practice/confidence-builder` | Keep |  |
| Daily Task | `/practice/daily-task` | Keep |  |
| Debate | `/practice/debate` | Merge | Conversation Arena |
| Executive EQ | `/practice/executive-eq` | Merge | Conversation Arena |
| Expert Answer | `/practice/expert-answer` | Agent | Tutor |
| Extempore | `/practice/extempore` | Keep | Speaking (hub) |
| Foresight | `/practice/foresight-trainer` | Merge | Decision Arena |
| Performance Grader | `/practice/grader` | Merge | Question Practice |
| Guess Game | `/practice/guess-game` | Merge | Brain Teasers |
| Interview | `/practice/interview` | Keep |  |
| Joke Coach | `/practice/joke-coach` | Agent | Writing Assistant |
| Boxing Coach | `/practice/martial-arts` | Keep |  |
| MCQs | `/practice/mcq` | Keep | Question Practice (hub) |
| Negotiation | `/practice/negotiation` | Keep | Conversation Arena (hub) |
| Observation | `/practice/observation-trainer` | Merge | Photo Coach |
| Practice Log | `/practice/practice-log` | Keep |  |
| Puzzles | `/practice/puzzle` | Keep | Brain Teasers (hub) |
| Riddles | `/practice/riddle` | Merge | Brain Teasers |
| Simulator | `/practice/simulator` | Keep | Decision Arena (hub) |
| Solve an MCQ | `/practice/solve-mcq` | Agent after image upload | Quiz Master |
| Theoretical | `/practice/theoretical` | Merge | Question Practice |
| Visual Feedback | `/practice/visual-feedback` | Keep | Photo Coach (hub) |

### Promise Land (1)

| App | Path | Verdict | Goes to |
|---|---|---|---|
| Promise Land | `/tasks/promise-land` | Keep |  |

### Tasks (4)

| App | Path | Verdict | Goes to |
|---|---|---|---|
| Tasks | `/tasks` | Keep | Tasks (hub) |
| Counter & Countdown | `/tasks/counters` | Merge | Routines |
| Daily Schedule | `/tasks/daily-schedule` | Keep | Routines (hub) |
| Reminders | `/tasks/reminders` | Merge | Routines |

### Tools (25)

| App | Path | Verdict | Goes to |
|---|---|---|---|
| AI Detector | `/tools/ai-detector` | Agent | Writing Assistant |
| Ask AI well | `/tools/ask-ai` | Agent | Prompt Engineer |
| Charts | `/tools/charts` | Merge | Studio Editors |
| Creative Assets | `/tools/creative-assets` | Agent | Writing Assistant |
| Diagram | `/tools/diagram` | Keep | Studio Editors (hub) |
| Driving log | `/tools/driving-log` | Merge | Checklists and Logs |
| Food Diary | `/tools/food-diary` | Keep | Food (hub) |
| Home routine | `/tools/home-routine` | Merge | Checklists and Logs |
| Ingredients | `/tools/ingredients` | Agent after image upload | new Nutrition Coach |
| Live Transcription | `/tools/live-transcription` | Keep |  |
| Markdown Viewer | `/tools/markdown-viewer` | Merge | Notes |
| Message Refiner | `/tools/message-refiner` | Agent | Writing Assistant |
| Nutrition | `/tools/nutrition` | Agent after image upload | new Nutrition Coach |
| Prompt Generator | `/tools/prompt-generator` | Agent | Prompt Engineer |
| Prompt Refiner | `/tools/prompt-refiner` | Agent | Prompt Engineer |
| Recipes | `/tools/recipe-finder` | Keep | Recipes (hub) |
| Cookbook | `/tools/recipe-finder/cookbook` | Merge | Recipes |
| RSS Feed Manager | `/tools/rss/manager` | Merge | News Reader (settings) |
| RSS Viewer | `/tools/rss/viewer` | Keep | News Reader (hub) |
| Social Posts | `/tools/social-posts` | Agent | Writing Assistant |
| Spot the scam | `/tools/spot-scam` | Removed (by request) | — |
| Text to Speech | `/tools/text-to-speech` | Keep |  |
| Trip checklist | `/tools/trip-checklist` | Keep | Checklists and Logs (hub) |
| Vision Converter | `/tools/vision` | Agent after image upload | Notes Assistant |
| Web Search | `/tools/web-search` | Keep |  |
