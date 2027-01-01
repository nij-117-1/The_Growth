# Think Drills: architecture

## The parts

- **Hub page** (`webui/src/app/(authenticated)/think/page.tsx`): a server page. Reads the saved progress and the practice log, builds the list of tools, and passes them to the hub.
- **Drill page** (`webui/src/app/(authenticated)/think/[drill]/page.tsx`): a server page. Checks that the drill name is one of the five, reads the saved progress, and renders the trainer.
- **Think layout** (`webui/src/app/(authenticated)/think/layout.tsx`): wraps all Think pages in the area shell. Sets touch sizes for tablets and landscape phones (44px targets, 16px field text).
- **ThinkHub** (`webui/src/features/gym/think/components/ThinkHub.tsx`): renders the "Today" panel, the skill board, the practice strip, and the tool directory.
- **SkillLadder** (`features/gym/think/components/SkillLadder.tsx`): draws the five level steps for one skill.
- **Trainer** (`features/gym/think/components/Trainer.tsx`): a client component. Holds the whole set in memory: start, question, answer, reason, next, and result. Builds each question in the browser and checks each answer in the browser.
- **QuestionParts** (`features/gym/think/components/QuestionParts.tsx`): the memory "study" step, the typed digit answer ("Your digits"), and the row of marks for the set.
- **FigureView** (`features/gym/think/components/FigureView.tsx`): draws the pictures that questions use.
- **SessionResult** (`features/gym/think/components/SessionResult.tsx`): the end-of-set summary, level changes, and the "Look back" list.
- **Drill definitions** (`features/gym/think/lib/drills.ts`): the five drills (title, blurb, skills, length, address) and the question picker.
- **Question generators** (`features/gym/think/lib/logic.ts`, `spatial.ts`, `number.ts`, `focus.ts`, `shapes.ts`, `options.ts`, `rng.ts`): make questions from a seed. Pure code.
- **Progress rules** (`features/gym/think/lib/progress.ts`): the level rule, the record of recent answers, and the text for each skill.
- **Hub rules** (`features/gym/think/lib/hub.ts`): the 14-day practice strip and the suggested next skill.
- **Speed rules** (`features/gym/think/lib/speed.ts`): timed-mode rows for the summary.
- **Progress store** (`features/gym/think/lib/store.ts`): server-only reads and writes of the saved progress.
- **Server actions** (`features/gym/think/actions.ts`): `recordResultAction` (one answer) and `finishDrillAction` (one finished set).
- **Practice log store** (`features/gym/practice/lib/store.ts`): server-only reads and writes of the shared practice log.
- **Results store** (`features/gym/progress/lib/store.ts`): `recordSession` writes the dated result and the activity-log entry.
- **Catalogue** (`features/gym/catalog.ts`): the Think title, tagline, and exercise list.
- **User data store** (`features/user-data/lib/user-data-store.ts`): reads and writes one JSON file per account and namespace.

## Server and browser split, and why it matters

- The browser builds every question. `Trainer` calls `buildQuestion` from a random seed, so the question text, options, and the index of the correct option are all in the browser.
- The browser checks every answer against that index. The server is not asked whether an answer is right.
- The server only stores what the browser reports: the skill, the question kind, whether it was right, the answer time (when timed), and whether timed mode was on. It never receives question text.
- Progress on the screen updates first, in the browser. The save runs after, in a server action. If the save fails, the person sees "Your latest result could not be saved. You can keep practising." and the set carries on.
- Because the browser holds the answers, this app is for practice, not for scoring a test. The hub text says the drills "do not measure or raise IQ".

## Request path

```
Start button
  → Trainer builds 8 or 6 questions in the browser from a random seed
  → person picks an answer (or types digits, or presses 1 to N)
  → Trainer checks the answer in the browser and updates the screen
  → recordResultAction (server action)
      → validateIdentity() gets the owner
      → addResult writes the skill record in gym.think
      → logPractice appends one entry to gym.practice (kind "think")
      → revalidatePath("/think")
  → last question done → finishDrillAction (server action)
      → validateIdentity() gets the owner
      → checks the drill id and the set length
      → logPractice appends "set:<drill>" with zero counts
      → recordSession writes the dated result and the activity-log entry
      → revalidatePath("/think/session")
```

## Connections to other apps

- **Daily session** (`/think/session`): counts a finished set (the "set:" practice entry) as the day's thinking step, and links to `/think/daily`. See [Daily session](../daily-session/README.md).
- **Maths track** (`/think/maths`), **Codebreaker** (`/think/codes`), and **Signal Desk** (`/think/codes/signals`): write to the same shared practice log with the kind "think". Maths writes one entry per finished round, Codebreaker one per case, and Signal Desk one per set.
- **My progress** (`/gym/progress`): reads the dated results this app writes through `recordSession`.
- **Hub tool directory**: links to other Think apps. Those apps are documented in their own folders.

## AI and external calls

- No model is called from this app. The questions are generated by code from a random seed.
- No data leaves the server in this app. The only stored personal data is the person's practice results (see `data.md`).
- The eu-compliance-review skill does not need to apply to model calls here. It would apply if a model call were added.
