# People skills: how well does "The Growth" help?

## Summary

**Verdict: good places to rehearse, weak at helping someone actually get better.** Scores run from 2 to 6 out of 10.

The app has several AI role plays and some well-written writing exercises on apologising, saying no and repairing after an argument. A person can try words safely and get kind, specific feedback.

**Biggest gap: there is no "people skills" journey.** The tools sit in three different areas (Mind Gym, My Path, Practice). None asks where you are starting, sets a path from easy to hard, sends you to try it with a real person, and asks how it went. The one tool that does send you into real life (Confidence Builder) is about confidence, not relationships.

This report comes from reading the code. I did not run the app.

## Who the user is and what they need

All of this is assumption. A student, early-career worker or adult who finds some conversations hard: a parent who keeps calling, a friend who cancels, a boss, a teammate who does not do their share. They may be a teenager (the Real Situations tool allows for that, `src/features/path/situations/actions.ts:20`).

- **Worst moment:** the night before a hard talk, or just after it went badly.
- **What they need:** help with their own situation now, a few small habits to build, and proof they are handling people better than a month ago.

## Family and friends: 5/10

**What helps today**
- Everyday Conversations: pick partner, parent, friend or colleague, describe the situation, talk for up to 8 turns, get "what worked / try instead / you could say" (`src/features/gym/feel/components/Talk.tsx`, `src/features/gym/feel/types.ts:31-38`). The AI is told to soften when heard and push back when blamed (`src/features/gym/feel/actions/talk.ts:59`), which teaches the right thing.
- Perspective Switch and Listening Trainer, short writing tasks with feedback and past attempts (`src/features/gym/feel/exercises.ts:33,53`; `src/features/gym/components/ExerciseRunner.tsx`).
- Emotion Check-in names the feeling and the need, and is not sent to AI (`src/features/gym/feel/components/CheckIn.tsx`).

**Where it falls short**
- The conversation and its feedback are thrown away when you leave the page (stated at the bottom of `Talk.tsx`). There is nothing to look back on and no progress.
- Only four kinds of people. No child, brother or sister, grandparent, neighbour, teacher or housemate.
- It is all about problems. Nothing on staying in touch, making a new friend, showing thanks, or supporting someone who is grieving or ill. I searched the exercises and situation lists and found none.
- No offline practice: nothing says "tonight, ask one question and just listen".

**How to make it better**
- Offer to save the three lines of feedback (not the chat), as Real Situations already does.
- Add an "Other" person, plus sibling, child, manager and neighbour.
- After feedback, offer one small real-life action and ask about it two days later.
- Add exercises for making friends, keeping in touch, thanking and comforting.

## Trust: 2/10

**What helps today**
- Only indirectly: the apology task includes sharing a friend's secret, and repair after a row (`src/features/gym/feel/exercises.ts:92,112`).

**Where it falls short**
- Nothing teaches how trust is built (keeping promises, being reliable, keeping confidences, being honest) or how much to trust a new person.
- Nothing on rebuilding trust over weeks, or noticing when someone is manipulating you. I searched for these topics and saw no exercise for them.

**How to make it better**
- A "promises I made" list with a gentle reminder and a weekly "did I keep them?". The user writes only what they want to.
- Scenario exercises: a friend asks you to keep a worrying secret; someone new asks to borrow money; you let someone down twice.
- A short, calm guide on healthy and unhealthy behaviour in a relationship, with when to ask a trusted person for help.

## Boundaries: 5/10

**What helps today**
- "Say no kindly" has realistic starters (work, friend, relative asking for money, committee) and checks that the no is clear, not buried in apologies (`src/features/gym/feel/exercises.ts:72`). This is the best single piece in this group.
- Confidence Builder can focus on speaking up and asking for help (`src/features/practice/confidence-builder/options.ts:23-29`).

**Where it falls short**
- It practises the first "no" only. Real life is the second and third push, guilt and sulking. The writing task has no one pushing back.
- Nothing helps you work out what your limits are before you state them.
- Searching Practice for "boundary" is unlikely to find anything: the search words do not include it (`src/features/practice/hub/PracticePicker.tsx:17-42`). Labelled guess: I did not run the search.

**How to make it better**
- A "hold your no" role play where the AI pushes three times, getting harder.
- A short "what are my limits?" exercise (time, money, energy, privacy).
- A real-life step: say one small no this week, then record how it went.

## Teamwork: 2/10

**What helps today**
- "Say It Straight" rehearses team updates, status reports and giving feedback (`src/features/practice/clarity-trainer/lib/options.ts`).
- Mentor, handover and teammate role plays for some fields (`src/features/path/situations/scenarios.ts`).
- Coach Circle brings in a real person who can comment on your path (`src/features/path/coach/components/SharedPath.tsx`).

**Where it falls short**
- Every role play is one person against one AI. Nothing practises a group: a meeting where two people disagree, someone silent, someone taking over.
- Chat Rooms put one user with several AI agents (`src/features/chat-rooms/lib/room-model.ts`), but it has no teamwork goal or feedback.
- Nothing on splitting work, asking for help inside a team, or a teammate who does not contribute.

**How to make it better**
- A group scene with three AI teammates, using the existing chat room engine, ending in feedback on whether you included others and agreed who does what.
- A "after your real team meeting" three-question reflection.
- Offline challenge: ask a teammate what would make working with you easier.

## Leadership: 3/10

**What helps today**
- Executive EQ Simulator: tactful talk in a senior meeting, with private coaching and grades (`src/features/practice/executive-eq/lib/options.ts`).
- Interview practice has leadership questions (`src/features/practice/interview/lib/options.ts:13`).
- One career path stage suggests "Lead a piece of work from start to finish" (`src/features/path/map/lib/templates.ts:144`). It is a to-do line with no coaching behind it.

**Where it falls short**
- It is pitched at chief executives and board crises. A team captain, shift lead or first-time manager is not the default (you can type a custom role).
- The skills offered are refusal, silence, "implied authority" and "strategic ambiguity". That is office politics, not leading people. My judgement: it could teach vagueness that damages trust.
- No practice in delegating, giving praise or hard feedback to someone you lead, motivating, deciding with others, or owning a team mistake.
- Grades are kept only in this browser (`ExecutiveEqPage.tsx:39`).

**How to make it better**
- A "First-time leader" set: delegate a task, give feedback, settle two teammates, admit your own mistake, run a 10-minute meeting.
- A level path from "lead one small task" to "lead a team through a bad week".
- A monthly three-question note from a real teammate or coach.

## Negotiation: 6/10

**What helps today**
- The most complete tool here. Difficulty, stakes and opponent style; your own real situation can be the scenario; a walk-away point; a coach who reviews a draft before you send it; a debrief quoting your lines with better ones; six category scores; a recent-score list (`src/features/practice/negotiation/lib/prompts.ts`, `components/NegotiationProgress.tsx`).

**Where it falls short**
- No starting check or beginner lesson. A new user meets difficulty "Random" with no idea what a walk-away or open question is.
- The six scores are not tracked over time; the progress card shows a count, an average and recent results.
- History stays on one device (`NegotiationPage.tsx:49`).
- Preset topics are all money and business. No rent with a flatmate, chores, or screen time, unless you type it.
- No step for the real negotiation: a preparation sheet and "what happened?".

**How to make it better**
- A five-step ladder that unlocks by skill: ask a question, state your need, trade, hold your walk-away, handle a tough one.
- Save history to the account and show "your listening score went from 4 to 7".
- A printable one-page plan for the real talk, with a follow-up.
- Everyday presets (home, family, friends).

## Conflict handling: 5/10

**What helps today**
- Apologise well and Repair after a row, with sensible checks (`src/features/gym/feel/exercises.ts:92,112`).
- Pause and Reframe for calming down first (`src/app/(authenticated)/gym/feel/pause/page.tsx`).
- Difficult client and coach-after-a-loss role plays, with feedback saved (`src/features/path/situations/actions.ts:108-135`).
- Debate practises arguing a side, which helps reasoning more than making peace.

**Where it falls short**
- The pieces are not linked into "calm down, understand them, say it, agree, repair".
- Feedback is one-off. No way to see that you blame less than you did.
- Say It Straight and Executive EQ frame conflict as work only.

**How to make it better**
- One "I have a hard conversation coming" button that walks through the five steps using the existing tools.
- Track a few plain habits across attempts (asked a question, avoided "you always", named your need). Show them as trends, not as a grade of the person.
- Afterwards: "Did you have the talk? What happened?"

## What to build next

1. **A "People" home with one guided path.** Benefit: one place to find these skills and a next step each day. Gather existing exercises, add a short starting check (5 everyday situations) and levels. Effort M. Impact high.
2. **"Hard conversation" planner and follow-up.** Benefit: helps with the real problem today and closes the loop. Calm down, plan, rehearse, do it, reflect. Effort M. Impact high.
3. **Save feedback and show habits over time, on the account.** Benefit: proof of progress and a reason to return. Include Everyday Conversations, Negotiation, Say It Straight and Executive EQ, with view and delete. Effort M. Impact high.
4. **Real-life missions for people skills.** Benefit: skill moves off the screen. Reuse the Confidence Builder before-and-after flow with focuses such as listening, saying no, thanking, reconnecting. Effort S to M. Impact high.
5. **Fill the missing situations.** Benefit: covers home, friends, teams and new leaders: more people types, pushy "no", trust, group and first-time-leader scenes. Effort S for text, M for the group scene. Impact medium.

## Fix first

- **The activity log and XP view receive nothing from the app.** `recordActivity` is defined (`src/features/activity-log/lib/store.ts:35`) and shown in a README, but no app calls it. It also has no area for people or relationships (`src/features/activity-log/types.ts:3`).
- **Progress can be lost.** Negotiation, Say It Straight and Executive EQ history lives in browser storage only.
- **Two near-identical role plays** (Everyday Conversations and Real Situations) behave differently: one saves feedback and warns against real names, the other saves nothing and has no such warning. Make them match.
- **Growth overview shows none of these people skills by name.** Its sources (`src/features/growth/lib/data.ts:48-97`) include Mind Gym and My Path in general, but not Negotiation or Confidence Builder.

## Bold ideas (untested)

- **Ask a real person:** send a friend or coach two questions ("Do I listen better lately?"). They answer without an account; the user sees the answers privately. Needs care with consent.
- **Spoken rehearsal:** say it aloud, then get feedback on length, pauses and interrupting. The app already has voice features; I did not check how ready they are.
- **Both sides:** replay your own conversation playing the other person, while the AI says your lines the better way.
- **Family practice card:** a printable game for two people at the dinner table, with no screen.

## Open questions and not checked

- Who matters most: teenagers, students or working adults? It changes the situations to write first.
- Should people-skill history be saved at all? It is sensitive. It should be opt-in, deletable, and hold feedback rather than chats.
- Not checked: running the app, screen layouts, phone view, accessibility, and the real quality of AI feedback.
- Not fully read: Joke Coach, Battleground, Foresight Trainer, Simulator, Linguistic roleplay and politeness tools, message refiner, Learning courses (a user could generate a leadership course there; I did not test this), and agent builder.
- I did not confirm which field a user without a path sees in Real Situations.
