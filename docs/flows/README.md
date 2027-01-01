# Flow docs index

This folder describes every app in the Growth web UI as the product is built today: what each app is for, which pages a person goes through, how it looks and behaves, what it stores, and what it must do. The code is the source of truth. Each doc was written from reading the source in `webui/src`, and none of them has been checked in a running browser.

The app list and names come from [APP_CATALOGUE.md](../APP_CATALOGUE.md). Every page in the app is listed in [APP_LISTER.md](../APP_LISTER.md). The architecture of the web UI as a whole is in [webui/architecture.md](../webui/architecture.md).

## How each app folder is laid out

Each app lives at `docs/flows/<category>/<app>/`, with six files:

- `README.md`: summary, where the app is reached, sub-apps, tabs and modes, access, exits, and open questions.
- `architecture.md`: the parts, the server and browser split, the request path, and AI or external calls.
- `flow.md`: the numbered pages and order, then a spec for each page (on-screen text, states, actions).
- `design.md`: the layout on desktop and phone, the patterns, colour roles, and interaction rules.
- `data.md`: the stored records and fields, an example record, and the lifecycle.
- `requirements.md`: numbered requirements with status (Built, Partial, Not built, Unknown), an acceptance check, and the source.

Sub-apps, tabs, and modes are described inside their parent app. Grouped docs (shared pages, the gym exercise engine, and the agents) are described in the section below.

## Think

Logic, patterns, focus and judgement. Sixteen apps.

- [Think Drills](think/think-drills/README.md): train logic, patterns, focus and judgement, with five drills and two exercises.
- [Puzzles](think/puzzles/README.md): a fresh reasoning puzzle, with hints and feedback on your logic.
- [Bias Trainer](think/bias-trainer/README.md): scenarios that catch a thinking bias so you learn to spot it.
- [Maths track](think/maths-track/README.md): learn maths topic by topic, with typed answers and worked steps.
- [Daily session](think/daily-session/README.md): review, memory and thinking in about fifteen minutes.
- [Riddles](think/riddles/README.md): sideways-thinking riddles, with hints and feedback on each guess.
- [Codebreaker](think/codebreaker/README.md): spot concealed messages, name the method and decode them.
- [Signal Desk](think/signal-desk/README.md): sort messages into clean or coded, and see misses and false alarms.
- [Observation](think/observation/README.md): look at a picture, write what you noticed, then see what you missed.
- [Foresight](think/foresight/README.md): decide, explain why, and learn what you missed about consequences.
- [Battleground](think/battleground/README.md): decide under pressure against an adaptive opponent, with every move scored.
- [Simulator](think/simulator/README.md): build a simulator for any environment and practise in it.
- [Guess Game](think/guess-game/README.md): narrow down a hidden answer with yes and no questions and clues.
- [Focus session](think/focus-session/README.md): one task for one stretch of time, without distractions.
- [Case File](think/case-file/README.md): judge what cluttered evidence really shows, and pin your proof.
- [Cross-Examine](think/cross-examine/README.md): question three witnesses, find the liar, and tell a lie from a mistake.

## Communicate

Speak, persuade and handle hard talks. Twelve apps.

- [Say It Straight](communicate/say-it-straight/README.md): make your point first, in fewer words.
- [Extempore](communicate/extempore/README.md): speak on a topic, hear yourself back, and keep your stories.
- [Hard conversation](communicate/hard-conversation/README.md): prepare a difficult conversation and rehearse it.
- [Confidence](communicate/confidence/README.md): small real-world steps, with a confidence rating before and after.
- [Debate](communicate/debate/README.md): defend a position against an AI opponent and get a judge's verdict.
- [Negotiation](communicate/negotiation/README.md): rehearse a money or terms conversation with a coach.
- [Executive EQ](communicate/executive-eq/README.md): say hard things tactfully in a simulated senior meeting.
- [Joke Coach](communicate/joke-coach/README.md): see what to fix in a joke and practise telling it.
- [Flattery](communicate/flattery/README.md): practise compliments that are believed, in a short live conversation.
- [Everyday Conversations](communicate/everyday-talk/README.md): try your words with the AI playing the other person.
- [Real situations](communicate/real-situations/README.md): practise the moments that count.
- [Chat rooms](communicate/chat-rooms/README.md): group talks with several agents and you.

## Language

Learn a language by using it. Fourteen apps.

- [Daily Language Lesson](language/daily-language-lesson/README.md): review, learn one new thing and use it, in about ten minutes.
- [My Words](language/my-words/README.md): review saved words with spaced repetition.
- [Everyday Phrases](language/everyday-phrases/README.md): words, phrases, signs and likely replies for real places.
- [Sounds and Script](language/sounds-and-script/README.md): learn letters and sounds, and tell similar ones apart.
- [Sentence Patterns](language/sentence-patterns/README.md): swap words in one pattern until it comes easily.
- [Word of the Day](language/word-of-the-day/README.md): a rich word with pronunciation, morphology and history.
- [Sentence of the Day](language/sentence-of-the-day/README.md): the daily featured sentence, with grammar and culture.
- [Snap](language/snap/README.md): photograph a sign, menu, label or bill and learn what it says.
- [Numbers by Ear](language/numbers-by-ear/README.md): hear prices, times and dates, and type them.
- [Overheard](language/overheard/README.md): listen to an announcement or shop talk and decide what to do.
- [Language Roleplay](language/language-roleplay/README.md): an in-character conversation with any persona you describe.
- [Language Quiz](language/language-quiz/README.md): personalised multiple-choice questions at your CEFR level.
- [Fill in the Blank](language/fill-in-the-blank/README.md): fill in the missing word and get help with mistakes.
- [Translation Challenge](language/translation-challenge/README.md): translate a real-life line and get it corrected.

## Create

Ideas, stories, art and music. Fourteen apps.

- [Creative Exercises](create/creative-exercises/README.md): exercises that help you have more and better ideas.
- [Idea Gym](create/idea-gym/README.md): answer a question with as many ideas as you can, then pick your best.
- [Craft Studios](create/craft-studios/README.md): practise art, music, writing or any other field, across ten studios.
- [Idea Mixer](create/idea-mixer/README.md): put two unrelated things together and see what comes out.
- [Story Sayer](create/story-sayer/README.md): learn topics as one growing story that keeps the facts and how they connect.
- [Daily Task](create/daily-task/README.md): one small practice task for your subject today.
- [Visual Feedback](create/visual-feedback/README.md): photograph your practice, get the next thing to fix, then retake it.
- [Figure drawing timer](create/figure-drawing-timer/README.md): draw whole poses against a timer.
- [Colour trainer](create/colour-trainer/README.md): train your eye to match and name colours.
- [Ear trainer](create/ear-trainer/README.md): listen and name what you heard.
- [Rhythm trainer](create/rhythm-trainer/README.md): listen to a rhythm and tap it back.
- [Metronome](create/metronome/README.md): a steady click to practise with.
- [Chord and tune player](create/chord-and-tune-player/README.md): type chords or a tune and hear it.
- [Record and listen](create/record-and-listen/README.md): sing or play, then hear yourself.

## Learn

Plan and understand a subject. Fifteen apps.

- [Study plan](learn/study-plan/README.md): AI-powered learning roadmaps with main points, milestones and progress.
- [Adaptive Tutor](learn/adaptive-tutor/README.md): explanations adapted to your level, style and scenario.
- [Key points](learn/key-points/README.md): the main points of a topic first, then expand what you want.
- [Course builder](learn/course-builder/README.md): build a topic one chapter at a time.
- [Maps and skills](learn/maps-and-skills/README.md): start from one point and grow a tree of branches.
- [How to be 1%](learn/how-to-be-1-percent/README.md): a plan based on what the most accomplished people in a field do.
- [Topic of the day](learn/topic-of-the-day/README.md): a focused daily topic inside each broader topic, with a small task.
- [Resources](learn/resources/README.md): personalised learning resources, a path summary and next steps.
- [Trends](learn/trends/README.md): search the latest news on a topic, with a summary and links.
- [arXiv](learn/arxiv/README.md): find research papers, read them, and ask questions about them.
- [Margin Reader](learn/margin-reader/README.md): read PDFs, highlight them and write in the margin.
- [Next topics](learn/next-topics/README.md): next-topic recommendations that build on what you know.
- [80/20 topics](learn/80-20-topics/README.md): the handful of topics that cover most day-to-day work in a field.
- [Learning tasks](learn/learning-tasks/README.md): a list of study tasks and what you have finished.
- [Milestones](learn/milestones/README.md): observable level-up milestones, evidence, and a portfolio.

## Remember

Make what you learn stay. Six apps.

- [Spaced revision](remember/spaced-revision/README.md): everything due for review today.
- [Memory drills](remember/memory-drills/README.md): recall training with words, numbers, names, lists and a palace.
- [Memory palace](remember/memory-palace/README.md): place items along a known route, then walk it to recall them.
- [Create mnemonics](remember/create-mnemonics/README.md): turn complex data into structured mnemonics and a retention plan.
- [Question bank](remember/question-bank/README.md): generate recall questions from your content and keep them in one bank.
- [Memory quiz](remember/memory-quiz/README.md): a random recall quiz, with forgotten questions returning first.

## Test yourself

Check what you really know. Eight apps.

- [MCQs](test-yourself/mcqs/README.md): multiple-choice questions on any topic, with answers and explanations.
- [Performance grader](test-yourself/performance-grader/README.md): score your answer, see what to fix first, and compare it.
- [Mastery](test-yourself/mastery/README.md): prove your field topic by topic, with five tabs.
- [Theoretical questions](test-yourself/theoretical-questions/README.md): theoretical and open-ended questions on any topic.
- [Challenges](test-yourself/challenges/README.md): a challenge sized to what you are learning, then a check of your answer.
- [Scoreboard](test-yourself/scoreboard/README.md): track the results that matter in your field.
- [Expert answer](test-yourself/expert-answer/README.md): a comprehensive subject-matter-expert answer to a high-level question.
- [Solve an MCQ](test-yourself/solve-an-mcq/README.md): paste an existing multiple-choice question and get the answer with reasoning.

## Wellbeing

Movement and martial arts. One app.

- [Boxing coach](wellbeing/boxing-coach/README.md): learn basic boxing alone, with a session for today and a technique path.

## Organise

Practice records for a skill. Two apps.

- [Practice log](organise/practice-log/README.md): log sessions, run a round timer, and see weekly minutes and streaks.
- [The Edge](organise/the-edge/README.md): push one skill up a ladder of harder bars. Not linked from the menu.

## Work and money

Jobs, interviews and projects. Seven apps.

- [Job board](work-and-money/job-board/README.md): track job applications and next steps.
- [CV builder](work-and-money/cv-builder/README.md): build a CV from your own facts.
- [Choose a skill](work-and-money/choose-a-skill/README.md): try one thing for a week before you commit.
- [Money practice month](work-and-money/money-practice-month/README.md): live one invented month and watch the balance.
- [Interview](work-and-money/interview/README.md): practise for a real interview, one question at a time.
- [Project recommender](work-and-money/project-recommender/README.md): hands-on project ideas matched to your topic and level.
- [Get known](work-and-money/get-known/README.md): build real work and a reputation.

## General

Search, diagrams, files and speech. Nine apps.

- [Web search](general/web-search/README.md): direct links to real pages, to check a fact or find a source.
- [Diagram](general/diagram/README.md): describe a process in words and get an editable diagram (Mermaid or Draw.io).
- [Vision converter](general/vision-converter/README.md): convert an uploaded image into structured Markdown.
- [Charts](general/charts/README.md): turn your numbers into a chart you can download or paste.
- [Markdown viewer](general/markdown-viewer/README.md): edit Markdown and preview the rendered output.
- [Live transcription](general/live-transcription/README.md): record speech, see it transcribed, and turn it into notes.
- [Text to speech](general/text-to-speech/README.md): read text aloud with your browser's voices, and save each reading.
- [AI detector](general/ai-detector/README.md): estimate how AI-written a text reads, and rewrite it.
- [RSS reader](general/rss-reader/README.md): browse and filter articles from your feeds.

## Personal

Your feelings, body, food, tasks, notes and money. Thirty-two apps.

Feelings and calm:

- [Feel](personal/feel/README.md): name feelings, calm down and practise conversations.
- [Stressed now](personal/stressed-now/README.md): calm your body, sort the problem and act on one thing.
- [Pause and reframe](personal/pause-and-reframe/README.md): breathe first, then look at the moment again.
- [Wait ten minutes](personal/wait-ten-minutes/README.md): wait before acting on an urge or an angry reply.
- [Bounce back](personal/bounce-back/README.md): keep the lesson, drop the rest and try again.
- [Emotion check-in](personal/emotion-check-in/README.md): name what you feel in about a minute. Not sent to AI.
- [Feeling patterns](personal/feeling-patterns/README.md): patterns counted from what you saved about your feelings.

Body and recovery:

- [Body basics](personal/body-basics/README.md): sleep, movement and food, one small step at a time.
- [Sleep](personal/sleep/README.md): log your nights and see your weekly average.
- [Exercise timers](personal/exercise-timers/README.md): timers for exercise and movement.
- [Body and recovery](personal/body-and-recovery/README.md): sleep, energy, soreness and training load.
- [Brain check-in](personal/brain-check-in/README.md): a short test to compare your memory, speed and reasoning over time.

Life admin and planning:

- [Notes](personal/notes/README.md): Markdown notes with live preview, folders, links and tags.
- [Tasks](personal/tasks/README.md): capture tasks in plain words and organise them by project, label, date and priority.
- [Daily schedule](personal/daily-schedule/README.md): recurring daily tasks at the times you choose, with streaks.
- [Money](personal/money/README.md): find your first money step, then practise before using real money.
- [Weekly review](personal/weekly-review/README.md): look back at your week and pick one change for the next.
- [Activity log](personal/activity-log/README.md): everything you have completed, as a plain overview or as quests.
- [Promises](personal/promises/README.md): write down what you promised people and look back once a week.
- [Reminders](personal/reminders/README.md): repeat reminders within your active hours and weekdays.
- [Counter and countdown](personal/counter-and-countdown/README.md): count toward a target, or run a timed countdown.
- [Promise Land](personal/promise-land/README.md): write goals and promises to yourself, and draw one when you need focus.
- [Path map](personal/path-map/README.md): the stages from today to the top of your field.
- [Coach circle](personal/coach-circle/README.md): let a mentor follow your progress and comment.
- [Trip checklist](personal/trip-checklist/README.md): get ready for a trip with a checklist.
- [Budget](personal/budget/README.md): one month on one sheet, with names and amounts only.
- [Money calculators](personal/money-calculators/README.md): calculators for savings, loans and interest.
- [Decision journal](personal/decision-journal/README.md): write what you expect from a decision, then compare.

Food and nutrition:

- [Food diary](personal/food-diary/README.md): log meals and supplements, and see calories, vitamins and minerals.
- [Nutrition](personal/nutrition/README.md): check vitamins, minerals and macros in a label, a meal photo, or a list of foods.
- [Ingredients](personal/ingredients/README.md): photograph a product's ingredients list for a nutrition analysis.
- [Recipes](personal/recipes/README.md): photo of your fridge or pantry, or a list, and recipes you can make.

## Other

Apps with no category in the catalogue. One app.

- [Steganography Lab](other/steganography-lab/README.md): find or hide messages in text and pictures.

## Shared docs

These docs cover many pages or exercises at once. Each has the same six files as an app folder.

- [Gym exercises](shared/gym-exercises/README.md): the shared exercise engine at `/gym/x/[id]`, the gym pages, and the 102 exercises listed in the gym registry.
- [Platform pages A](shared/platform-pages-a/README.md): the first half of the pages that are not catalogue apps.
- [Platform pages B](shared/platform-pages-b/README.md): the second half of the pages that are not catalogue apps.

## Built-in agents

- [Agents](agents/README.md): the 30 built-in agents, and the Motivation and Reflection page that an agent replaced.
