# Can "The Growth" help a person communicate better?

## Summary

**Verdict:** a good place to practise a second language. For speaking, listening, public speaking and storytelling it offers useful exercises, but not a route from beginner to competent.

**Biggest gap:** the app mostly judges *words on a screen*. It can turn speech into text, but I found nothing that judges how someone sounds: pace, pauses, clarity, pronunciation or tone. Those are the heart of speaking and public speaking.

**Second gap:** communication progress is scattered. The My Growth summary does not read language, interview, clarity or debate results (`src/features/growth/lib/data.ts:1-30`).

Scores: reading 5, writing 5, speaking 5, second language 7, listening 4, public speaking 4, storytelling 3.

This is from reading code only. I did not run the app.

## Who the user is and what they need (assumed)

- A student or working person who wants to be understood, and to be less nervous.
- Some are learning a new language. Some are improving how they communicate in one they already use.
- They need: to know where they stand, one next step, safe practice with honest feedback, a nudge to try it with real people, and proof they are improving.
- Best moment today: saying something, getting feedback, trying again. Worst moment (guess): facing a long list of tools and not knowing which one fits "I freeze when I present".

## Skills

### Reading: 5/10

**What helps today**
- Story Time writes a short story in the language being learned, with slow audio, tap-to-open sentences, new words to save and comprehension questions (`src/features/linguistic/story/components/StoryReader.tsx`, `story/lib/schema.ts:29`).
- Snap and Learn reads signs, menus and bills from a photo (`linguistic/lib/engine-tools.ts`, description only).
- Margin reads PDFs and answers questions about a page, chapter or book (`src/features/reader/lib/ask.ts:8`).

**Where it falls short**
- Better reading in your own language has no path: I found no reading level, speed or comprehension measure.
- In Margin the AI explains the text to you. I found no step where you prove you understood it, and no link from Margin to the saved word list.

**Make it better**
- Add "Check me" in Margin: after a chapter, the reader writes a three-line summary and answers two questions, then sees what was missed.
- Add "Save this word" in Margin, feeding the same spaced review.
- Keep a simple record: passages read and share of questions right.

### Writing: 5/10

**What helps today**
- Clarity Trainer gives a real situation (email, memo, apology), scores the answer, says what to cut, and compares attempts (`practice/clarity-trainer/lib/instructions.ts`, `lib/compare.ts`).
- Translation challenges grade an answer with feedback first (`linguistic/language-tester/lib/signatures.ts:108`).
- The Writing studio offers story, character, poetry and dialogue exercises (`gym/studio/studios.ts:42`, `gym/studio/exercises.ts:118-129`).

**Where it falls short**
- The exercises are separate. Nothing goes from a sentence, to a paragraph, to a structured piece.
- Rewriter and Message Refiner produce the better text for you. That helps today's message but not the skill (judgment).
- I found no view of a writer's repeated weaknesses across these tools.

**Make it better**
- In refiners, offer "Let me fix it first": show the problem, let the person rewrite, then reveal the AI version.
- Add a short ladder: clear sentence, clear paragraph, short message, one-page argument.
- Keep a "my three habits to fix" list from all writing feedback.

### Speaking (everyday and work): 5/10

**What helps today**
- Practice has a "Speak & persuade" group, including Debate and Interview (`practice/lib/practice-sections.ts:19-25`).
- Interview reads the question aloud and takes a spoken answer (`practice/interview/components/session/AnswerStage.tsx:83`), and tracks weak topics and trend (`interview/lib/progress.ts:67`).
- Confidence Builder is the best idea here: small real-world tasks, with a rating before and after (`practice/confidence-builder/types.ts:33-47`, `lib/schema.ts`).

**Where it falls short**
- The microphone only fills a text box. It is disabled unless the user has set up transcription in AI Settings (`voice/components/MicButton.tsx:33`), which a beginner may never do.
- The person can also just type, so "speaking practice" can involve no speaking.
- Clarity progress is described as per session (`ClarityTrainerPage.tsx:4`), so a long-term trend is hard to see.

**Make it better**
- Offer a "say it out loud" mode that hides the typing box until a recording is made.
- Where no transcription is set up, explain it in one step, or fall back to the browser's speech recognition (the app already has code for it in `tools/speech-input/lib/speech-recognition.ts`). Check privacy first, as browsers may send audio to their own service.
- Show one speaking trend across Interview, Clarity and Confidence Builder.

### Second language: 7/10

**What helps today**
- The strongest loop in my group. The user picks a language pair and a level from A1 to C2 (`language-profiles/lib/levels.ts:5`).
- Today's Session: review, learn, then a three-turn scene (`linguistic/today/lib/session.ts:7`).
- Mistakes go into My Words and come back for review (`linguistic/memory/store.ts:37`).
- Wide practice: sounds, patterns, numbers, everyday places, roleplay, politeness, culture, tests.

**Where it falls short**
- The starting level is self-declared. I found no placement test.
- I found no code that raises the level from results, and no "you can now do this" map.
- No feedback on pronunciation. Sounds and Script plays sounds (`sounds/components/Drill.tsx:102`), but I found no step that checks the learner's own voice.
- The Today page and My Growth do not read language work, so due words can be missed (`today/lib/data.ts`, `growth/lib/data.ts:1-30`).

**Make it better**
- A five-minute placement check that sets the level, repeated monthly.
- A "Can do" map by place (order food, see a doctor), ticked by proof from scenes and listening.
- "Say it back": record, compare with the expected words, replay both. Label it as a rough check, not an accent score.
- Put due words and Today's Session on the main Today page.

### Listening: 4/10

**What helps today**
- Overheard plays an announcement or shop talk and hides the words until you answer (`overheard/components/OverheardPlayer.tsx:1`). This is very good design.
- Numbers and Time drills prices and times by ear. Stories can be played slowly.
- The Listening Trainer asks what a person really meant and what to say back (`gym/feel/exercises.ts:53`).

**Where it falls short**
- Audio listening practice is built around the second language. For listening to people in your own language, the Listening Trainer is written text, typed answers.
- No practice of holding a longer talk in mind, taking notes, or summarising back.
- No offline task such as "in your next conversation, repeat their point before replying". No listening score over time.
- Without a set-up voice service the browser's own voice is used (`voice/lib/speaker.ts:5`). Quality and language coverage will vary (guess).

**Make it better**
- "Listen and play back": hear a 60-second talk once, then say the main point, the feeling and one question.
- A ladder: slow, natural speed, two speakers, background noise.
- A real-life listening mission with a two-line note afterwards.

### Public speaking: 4/10

**What helps today**
- Clarity Trainer covers presentation openings and pitches, with a stopwatch against an ideal length (`clarity-trainer/lib/options.ts:24`, `components/SpeakingTimer.tsx`).
- Stage Presence and Acting give short drills (`gym/studio/exercises.ts:150-162`).
- Debate gives an opponent and a verdict.

**Where it falls short**
- The timer records no audio (`SpeakingTimer.tsx:3`). The person is timed, then types or dictates from memory.
- Studio tools say plainly that no audio is sent and the AI reads only words (`gym/studio/exercises.ts:85`). Posture, eyes and voice rest on self-report.
- There is no full speech flow: outline, rehearse, handle questions, review, give the real talk.
- Nervousness is not handled as part of the journey, apart from Confidence Builder, which is separate.
- Guess: transcription may remove "um" and "uh", which would undercount filler words.

**Make it better**
- A "Speech Rehearsal" tool (see build item 1).
- Replay of your own take, with a checklist: opening, one message, pauses, ending.
- A real-audience ladder: alone, one friend, small meeting, larger room, with before and after nerves ratings.

### Storytelling: 3/10

**What helps today**
- Story Builder and Dialogue Practice grow a written story and check want, obstacle and turn (`gym/studio/exercises.ts:118-129`).
- Joke Coach has a story style and practises delivery and timing in text (`joke-coach/lib/options.ts:27,63`).
- Improv and Visual Story add playful practice.

**Where it falls short**
- There is no tool for *telling* a true story about yourself to people.
- No story structure taught step by step, no story bank, no telling one story at different lengths.
- "Story Time" and "Story Sayer" sound like storytelling but train reading and memory (`learning/story-sayer/README.md:3`). This may mislead.

**Make it better**
- A "Story Bank": capture a real moment, shape it (scene, problem, turn, point), tell it aloud in 30, 60 and 120 seconds, and reuse it in interviews and talks.
- Feedback on whether the listener would know why it matters.
- A mission: tell it to a real person and note their reaction.

## What to build next

1. **Speech Rehearsal (effort L, impact high).** Record a talk, replay it, see the transcript, time, words per minute, long pauses and filler words, set one goal, retake. Gives honest feedback on delivery, not only wording. Audio needs a clear notice about where it goes, and a way to delete it. Start small: replay plus time plus one self-check.
2. **One communication home (effort M, impact high).** Ask "What do you want to get better at?" (present, listen, converse, write, a language), do a short first attempt as a baseline, then suggest one next exercise. Solves finding, starting level and path together.
3. **One progress record (effort M, impact high).** Each finished exercise feeds the activity log and My Growth, and due words show on Today. Gives a reason to come back without nagging.
4. **Story Bank (effort M, impact medium to high).** Turns a near-absent skill into a usable one, and supports interviews and talks.
5. **Real-life missions (effort S, impact medium to high).** Extend the Confidence Builder pattern to listening, speaking and language: "ask one question in the meeting", "order in your new language". Rate before and after.

Leave out for now: accent scores out of 100, camera-based body-language grading, and public leaderboards. Each risks false certainty or shame.

## Fix first

- **The activity log has nothing feeding it.** `recordActivity` is defined (`activity-log/lib/store.ts:35`), and a search of `src` found it otherwise only in the README. The page at `/growth/log` would stay empty of this work. It is uncommitted work, so this may be in progress.
- **Voice can be a dead end.** The mic is greyed out without setup, and the hint is mainly a tooltip, which phones do not show well (`MicButton.tsx:33`).
- **Practice reminders see one log only.** "Get back to practice" depends on Practice Log minutes (`growth/lib/next-step.ts:67`, `growth/lib/data.ts:16`). I found no Clarity, Interview or roleplay code that writes to that log, so someone who practised there could still be told to get back to it.

## Bold ideas (untested)

- **Teach-back partner:** explain something aloud to an AI "listener" who is confused on purpose and interrupts with fair questions.
- **Listener's view:** after your talk, the AI says only what it *understood and remembered*. You compare that with what you meant.
- **Then and now:** keep the first recording and replay it beside today's after a month.
- **Practice with a person:** a shareable prompt card and three-line feedback form for a friend. No account needed.

## Open questions and not checked

- Is the main user learning a language, or improving communication for work? That changes the order above.
- Are most users able to set up transcription? Should the app provide it?
- May recordings be stored, and for how long?
- Not checked: screens on phone or desktop, real AI output quality, audio quality by language, accessibility of audio controls, dashboard widgets, the Agent Builder tutor and Chat, admin page settings that may hide tools.
- Several tools (Snap, Reply, Politeness, Culture, Numbers, Patterns) were judged from their descriptions, not their full code.
- "I found no" means a text search and reading of the main files, not proof of absence.
