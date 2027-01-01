# Maths track: architecture

## The parts

- **Route page** (`webui/src/app/(authenticated)/think/maths/page.tsx`): a server page with `force-dynamic`. Reads the saved maths record, works out which review kinds are due, and renders the track.
- **MathsTrack** (`webui/src/features/gym/maths/components/MathsTrack.tsx`): a client component. Holds the progress, the due list, the open round, and the summary. Keeps the open round in the tab's session storage.
- **TrackHome** (`features/gym/maths/components/TrackHome.tsx`): the start page. The next-step card, the paused round, the topic cards, and the links.
- **QuestionCard** (`features/gym/maths/components/QuestionCard.tsx`): one question. The typed answer, the check, the first-step hint, the verdict with the steps, and the next step.
- **RoundSummary** (`features/gym/maths/components/RoundSummary.tsx`): the end of a round. The score, level moves, the "Worth another look" list of misses, and the next actions.
- **DataChart** (`features/gym/maths/components/DataChart.tsx`): draws the small chart for "Reading data" questions.
- **LevelBar** (`features/gym/maths/components/LevelBar.tsx`): draws the three level steps for a topic.
- **Topics and questions** (`features/gym/maths/lib/topics.ts`): the ten topics, their titles and blurbs, the question makers for each level, the worked steps, and the answer parser. Pure code.
- **Round rules** (`features/gym/maths/lib/round.ts`): builds a round, checks an answer, moves to the next question, and reads a saved round from the tab. Pure code.
- **Progress rules** (`features/gym/maths/lib/progress.ts`): the level rule, the review schedule, the due list, and the suggested topic. Pure code.
- **Shared review rule** (`features/learning/memory-questions/lib/review.ts`): the box schedule used by the review list.
- **Store** (`features/gym/maths/lib/store.ts`): server-only read and save of the maths record.
- **Server action** (`features/gym/maths/actions.ts`): `saveMathsRoundAction`. Saves the counted answers, writes the log entry and the dated result.
- **Shared practice log and results** (`features/gym/practice/lib/store.ts`, `features/gym/progress/lib/store.ts`).
- **Random numbers** (`features/gym/think/lib/rng.ts`): a seeded generator shared with the Think drills.

## Server and browser split

- Questions, answers, and worked steps are made in the browser. The browser knows the right answer and checks the typed answer itself.
- The server only receives the round's id, its mode, and the list of counted answers (topic, level, and right or wrong). The server validates the list (at most 30 answers, each level 1 to 3).
- The server recomputes the new levels and review schedule from the saved record, not from the browser's copy.
- The browser updates its own copy of the progress from the save response.
- The open round is kept in the tab's session storage. It is not sent to the server until the round finishes.

## Request path

```
Start (or a topic card, or "Try missed ones again")
  → startRound builds six questions in the browser from a seed
  → person types an answer, checks it (isRight in the browser)
  → wrong answer: a similar question is added to the queue (not counted)
  → "Show me the first step": marks the question as hinted
  → last question done → save starts
      → saveMathsRoundAction (server)
          → validateIdentity() gets the owner
          → saveMaths applies the counted answers to the stored record
              (level rule and review schedule)
          → logPractice appends "maths:<mode>" (kind think)
          → recordSession writes the dated result and the activity-log entry
          → revalidatePath("/think/maths")
          → returns the new progress
      → browser shows the summary; "Try saving again" if the save fails
```

## Connections to other apps

- **Think hub**: links to this app from the "Learn and apply" group.
- **Think drills**: the random generator is shared with the drills. The practice log entries are shared with the Think drills and the Daily session.
- **Spaced revision**: the review schedule uses the same box rule as the memory-question review. The review schedule here is separate from the spaced revision data.
- **My progress** (`/gym/progress`): reads the dated results written here.

## AI and external calls

- No model is called from this app.
- The stored data is the person's maths practice (see `data.md`). No personal text is typed into this app.
- eu-compliance-review does not need to apply to a model call here. It applies only to the stored practice record (retention and export are not described in this app).
