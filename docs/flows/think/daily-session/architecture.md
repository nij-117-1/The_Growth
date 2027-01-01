# Daily session: architecture

## The parts

- **Route page** (`webui/src/app/(authenticated)/think/session/page.tsx`): a server page with `force-dynamic`. Reads the practice log and the due counts, builds the view, and renders it.
- **Loading screen** (`webui/src/app/(authenticated)/think/session/loading.tsx`): a server component shown while the page loads. A status region reads "Loading today's session..." with two grey placeholder blocks.
- **DailySession** (`webui/src/features/gym/daily-session/components/DailySession.tsx`): renders the steps, the current step, the 14-day record, and the check-in card. Has no client directive; it renders on the server.
- **Session view** (`features/gym/daily-session/lib/view.ts`): pure code. Builds the stations, the current step, the minutes left, the 14 day marks, the days practised, and the check-in state from the log and the due counts. Has tests next to it.
- **Session steps** (`features/gym/practice/lib/session.ts`): pure code. The three steps in order, and whether the check-in is due (every 30 days).
- **Practice log store** (`features/gym/practice/lib/store.ts`): server-only read of the practice log.
- **Memory exercises** (`features/gym/memory/lib/exercises.ts`): the titles, blurbs, and links for each memory exercise, and the list of those used for the automatic pick.
- **Think drills** (`features/gym/think/lib/drills.ts`): the Daily Mix and the other drill titles and links.
- **Due counts** (`features/learning/memory-questions/lib/db.ts`, `review.ts`; `features/learning/memory-revision/lib/summary.ts`): read the number of sets and questions that are due. Read only by this page.
- **Master subject scope** (`features/master-subject/lib/context.ts`): decides which subject's due items are counted.
- **Identity guard** (`features/identity/lib/auth-guard.ts`): `validateIdentity()`.

## Server and browser split

- The whole page is built on the server. The browser receives finished text and links, and has no logic of its own except the "Pick a different one" disclosure (a native element) and the day-mark tooltips.
- The page is read-only. No server action exists in this app. Nothing the person does here is saved by this page.
- The due counts are read on the server. If they fail, the page still renders, with "The due count could not be loaded." in the review step.

## Request path

```
Page load (GET /think/session)
  → validateIdentity() gets the username
  → in parallel:
      → readPracticeLog(username) (null if it fails)
      → dueReviews(username, now):
          → getMasterSubjectScope(username)
          → getMemorySummary and listQuestions (due counts)
          → null if any read fails
  → buildSession(log, due, now) builds the stations, the days, and the check-in state
  → DailySession renders; logFailed is true when the log could not be read
  → the history and check-in cards are hidden when the log could not be read
```

## Connections to other apps

- **Think drills**: the thinking step's Daily Mix writes the "set:" log entry that marks the step done here.
- **Memory apps** (memory drills, memory palace, spaced revision, question bank): their practice entries mark the memory step done, and their due items set the review step.
- **Brain check-in** (`/personal/brain-check-in`): the check-in card links there. A check-in entry in the log sets the "last check-in" text.
- **Today page and Mind Gym home page**: both link here.

## AI and external calls

- No model is called from this page.
- No data leaves the server. The page reads the practice log and due counts for the signed-in account.
- eu-compliance-review does not apply to a model call here. The page does show the person's practice history (the 14-day record) on screen, which is personal information shown only to that person.
