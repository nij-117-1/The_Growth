# The Edge: architecture

## Parts

- **Page** (`webui/src/app/(authenticated)/gym/edge/page.tsx`): sets the title "The Edge | Mind Gym" and renders the Edge component. It is a server component shell.
- **Component** (`webui/src/features/gym/edge/components/Edge.tsx`, about 430 lines): the lines column, the line switcher, the three phases (the call, the attempt, and the result), the drill, the calls summary, and the remove confirm. Client component.
- **Server actions** (`webui/src/features/gym/edge/actions.ts`):
  - `listLinesAction`: returns the lines, each with the seconds left on an open bar.
  - `addLineAction`, `removeLineAction`: add or remove a line.
  - `startBarAction(id, call)`: records the call, asks the model for a task, starts the clock.
  - `submitBarAction(id, response)`: records the answer and the send time, then judges it.
  - `giveUpAction(id)`: closes the bar as a miss.
  - `drillAction(id, ruleId, response)`: judges one rule on a new version. Saves nothing.
- **Pure rules** (`webui/src/features/gym/edge/lib/ladder.ts`):
  - the ten steps (each with the time limit, word limit, and rule that applies from that level);
  - `barFor(level)`: builds the bar for a level, with everything below it;
  - `scoreChecks`: builds the checks; time and word count are measured here, other rules come from the judge;
  - `closeBar`: closes the open bar; the line moves up only when every check is met;
  - `calls`: scores your calls (said "probably not" and cleared anyway, said "yes" and missed).
- **Storage** (`lib/store.ts`): reads and writes the user's lines through the user data store.
- **Shared types**: `features/gym/types` (`ActionResult`).

## Server and browser split

- The server keeps the clock. The time you have is measured from the server's start time, with a grace of 5 seconds for the round trip. The browser only displays the countdown.
- The browser keeps your typed answer in local storage while you type, so a reload does not lose it. The draft is removed after a successful send.
- The server judges the answer, scores the measured checks, decides whether the bar is cleared, and saves the result.
- The task is written by the model once per bar; it is stored on the open bar so a reload shows the same task.

## Request path

```text
Yes, I will / Probably not (Between panel)
  → startBarAction(id, call)
  → validateIdentity(); nextLevel(line)
  → getLlmForCurrentUser(); runStructured(task schema)
      sections: Skill, Earlier tasks (last five), Variety seed
  → open bar saved with task, call, level, startedAt
  → Attempt panel shows the task and the clock

Send it (Attempt panel)
  → submitBarAction(id, response)
  → sets submittedAt (so a failed judge call does not make the answer late)
  → judge(...): runStructured(verdict schema)
      sections: Skill, Task, Rules, Answer
  → scoreChecks(bar, seconds, response, verdicts)
  → closeBar(line, checks, now): cleared only if every check is met
  → result panel: "Cleared level N" or "Level N not cleared yet"

Check this part (Drill, in the result)
  → drillAction(id, ruleId, response)
  → judge one rule → "That part holds now." or "Not yet."
  → nothing is saved
```

## Connections to other apps

- None found in code. The Edge does not write to the practice log, the progress list, or the activity log. Its results are only in its own file.

## AI and external calls

- **What runs on the server**: the task model call (`startBarAction`), the judge call (`submitBarAction`), and the single-rule drill call (`drillAction`). Each uses the signed-in user's model configuration (`getLlmForCurrentUser`) through the plain AI runner, so no master subject context is sent.
- **What user data is sent**:
  - task writing: the skill name, the five most recent tasks, and a random variety seed;
  - judging: the skill name, the task, the rules (id and text), and your answer;
  - drill: the skill, the task, the one rule, and the new version you typed.
- **What comes back**: a task (text) for the task call; for the judge, a verdict per rule (met or not, and a one-sentence note).
- **On failure**: an error message on the page. On a failed judge call, the answer is already locked on the server; the page reloads the lines and shows the state. "Sending shares the task and your answer with your AI model for judging." is shown in the result area.
- **Disclosure**: the page's description says "Tasks and answers go to your AI model." The drill says "Sends this one rule and your new version to your AI model. Nothing is saved."
- **eu-compliance-review applies**: the learner's written answers and skill names go to a model and are kept in the result history.
