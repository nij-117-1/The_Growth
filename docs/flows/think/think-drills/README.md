# Think Drills

## Summary

Think Drills is the Think hub at `/think`. It lists short training drills for four thinking skills (pattern and logic, spatial, number sense, and focus and memory), a Daily Mix that covers all four, and the other Think tools. Each drill is a set of questions answered one at a time. The person picks an answer, reads the reason, and moves on. Results are saved to the person's account.

The hub also lists two exercises, Argument Checker and Problem Solving Lab. They open in the shared exercise runner at `/gym/x/<id>`, not in this app. They are described in the shared gym exercises doc, not here.

The drill terms used in this doc:

- **Drill**: one trainer with a fixed set length and a fixed list of skills (for example "Spatial Trainer").
- **Set**: one run of a drill, from "Start" to the result screen.
- **Skill**: one of four thinking skills: `logic` (shown as "Pattern and logic"), `spatial` ("Spatial"), `number` ("Number sense"), `focus` ("Focus and memory").
- **Level**: a practice level from 1 to 5 for each skill. It is a practice level, not an ability score.

## Where it is reached

- Navigation board: the Think category, "Start here" group, shows "Think Drills" linking to `/think` (`webui/src/features/navigation/lib/app-categories.ts`, line 26).
- Other links into this app: the Daily brain session's thinking step links to `/think/daily`; the My progress page links "Open the Daily Mix" to `/think/daily`.
- Every URL:
  - `/think`: the hub (`webui/src/app/(authenticated)/think/page.tsx`).
  - `/think/daily`: Daily Mix.
  - `/think/pattern-logic`: Pattern and Logic.
  - `/think/spatial`: Spatial Trainer.
  - `/think/numbers`: Number Sense.
  - `/think/focus-memory`: Focus and Memory.
  - `/gym/x/think-argument`: Argument Checker (shared runner).
  - `/gym/x/think-problem-lab`: Problem Solving Lab (shared runner).
- The five drill URLs are served by one dynamic route, `/think/[drill]`. Any other name returns the not-found page before the identity check runs. There is no separate `daily/page.tsx`.
- Redirects from old addresses (`webui/next.config.ts`, line 119, permanent): `/gym/think/:path*` moves to `/think/:path*`. The navigation registry also maps `/gym/think` to `/think`.

## Sub-apps, tabs, and modes

- **Daily Mix** (`/think/daily`): 8 questions, taking the four skills in turn. Shares the hub's saved progress and the same design. Finishing it counts as the day's thinking step.
- **Pattern and Logic** (`/think/pattern-logic`): 6 questions on the logic skill (sequences, picture grids, deduction). Shares data and design.
- **Spatial Trainer** (`/think/spatial`): 6 questions on the spatial skill (turn a shape, fold paper, find a way). Shares data and design.
- **Number Sense** (`/think/numbers`): 6 questions on the number skill (mental maths, estimates). Shares data and design.
- **Focus and Memory** (`/think/focus-memory`): 6 questions on the focus skill (remember digits, pattern, spot a letter). Memory questions show something, then hide it. Shares data and design.
- **Argument Checker** (`/gym/x/think-argument`): an exercise, about 5 minutes, in the "Reason it out" group. Runs in the shared exercise runner. Its data is not stored by this app. Described in the shared gym exercises doc.
- **Problem Solving Lab** (`/gym/x/think-problem-lab`): an exercise, about 10 minutes, in the "Reason it out" group. Same note as above.

Timed mode and the untimed memory option are switches on the drill start screen, not separate apps. See `flow.md`.

## Access

- Every page reads the signed-in username with `validateIdentity()` (`webui/src/features/identity/lib/auth-guard.ts`). If there is no valid session, the person is sent to sign in.
- The server actions that save results call `validateIdentity()` again. The owner is never taken from the browser.
- The drill route checks the drill name first, then the identity.

## Exits and outcomes

- **All drills**: on the result screen, a link to `/think`.
- **Practise <drill> next**: on the result screen, a link to the weakest other skill's drill (the suggestion rule is in `features/gym/think/lib/hub.ts`).
- **Go again**: starts a new set of the same drill on the same screen.
- **Hub tool directory** (group "Learn and apply"): Maths (`/think/maths`), Focus session (`/think/focus-session`), Decision journal (`/personal/decisions`), My progress (`/gym/progress`).
- **Hub tool directory** (group "Reason it out"): Bias Trainer (`/think/bias`), Case File (`/think/deduction`), Cross-Examine (`/think/cross-examine`), Codebreaker (`/think/codes`), and the two exercises above.
- **Hub tool directory** (group "More practice tools"): Puzzle (`/think/puzzle`), Riddle (`/think/riddle`), Guess Game (`/think/guess-game`), Observation (`/think/observation-trainer`), Foresight (`/think/foresight-trainer`).

Outcome of a finished set: a practice-log entry, a dated result, a level change per skill, and a row in the Daily session's 14-day record.

## Open questions

- Phone and tablet layout was not run in a browser. Layout statements come from reading the code only.
- The hub's "Today" strip uses the practice log. Whether it updates at once after a set was read from `revalidatePath` calls, not run.
- The question generators (`features/gym/think/lib/logic.ts`, `spatial.ts`, `number.ts`, `focus.ts`) were not read line by line. This doc describes what each drill trains, from the drill definitions and the catalogue.
- Whether any screen calls `clearProgress` in `features/gym/think/lib/store.ts` was not checked.
- No export of this app's data was found. Not checked beyond the code in this app.
- The catalogue says the Daily session takes about 15 minutes. The code shows about 5 minutes per step, which is the same total.

## Index

- [Architecture](architecture.md): the parts, the server and browser split, and the request path.
- [Flow](flow.md): the two pages, their states, and the actions.
- [Design](design.md): layout, patterns, colour roles, and exceptions to the project UI rules.
- [Data](data.md): the saved records and their fields.
- [Requirements](requirements.md): numbered requirements with status and source.
- Related apps: [Daily session](../daily-session/README.md), [Maths track](../maths-track/README.md), [Puzzles](../puzzles/README.md), [Bias Trainer](../bias-trainer/README.md), [Focus session](../focus-session/README.md), [Decision journal](../../personal/decision-journal/README.md).
- Shared exercises: [Gym exercises](../../shared/gym-exercises/README.md).
- Architecture doc of the webui: [webui architecture](../../../webui/architecture.md).
