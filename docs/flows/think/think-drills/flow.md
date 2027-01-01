# Think Drills: flow

## Order of pages

1. `/think`: the Think hub. The person chooses a drill or a tool.
2. `/think/<drill>`: the drill start screen for Daily Mix, Pattern and Logic, Spatial Trainer, Number Sense, or Focus and Memory.
   - On "Start", the same route shows the question screen.
   - Memory questions show a study step first, then hide it.
   - When the set ends, the same route shows the result screen.
3. Exercises `/gym/x/think-argument` and `/gym/x/think-problem-lab` are not part of this flow. They open in the shared exercise runner.

Branches:

- Unknown drill name: the not-found page. No identity check runs first.
- No practice log (the log could not be read): the "Today" panel shows no history strip. The hub still renders.
- Save fails after an answer: the alert shows, and the set carries on.
- Save fails at the end of a set: the alert shows on the same screen.
- Timed mode on: the answer time is saved for maths, estimate, and spot questions only.
- Untimed memory option on: the memory study step does not hide by itself; the person presses "Hide and answer".

---

## Page 1: Think hub

**Identity**

- Route: `/think`.
- Source: `webui/src/app/(authenticated)/think/page.tsx`, with `webui/src/features/gym/think/components/ThinkHub.tsx`.
- Route group: `(authenticated)` is removed. The URL is `/think`.
- Server component (the page). `ThinkHub` has no client directive and renders on the server.

**Purpose**

- Show the person what to practise next and the other Think tools.

**Layout regions**

1. Page header: the title and tagline.
2. Drills section: the "Today" panel, the skill board, and a short note under them.
3. Tool directory: one section per group, in three columns on wide screens.

**On-screen text**

Source: `webui/src/features/gym/think/components/ThinkHub.tsx` unless noted.

- Page title (from `APP_INFO.think.title` in `webui/src/features/gym/catalog.ts`): "Think".
- Tagline (from `APP_INFO.think.tagline`): "Train logic, patterns, focus and judgement."
- Today panel:
  - Heading: "Daily Mix".
  - Blurb: "A short set across all four skills." followed by "8 questions, about 5 minutes."
  - Shown when the set was finished today: "You have finished a set today."
  - Shown when no skill has been answered yet: "For example", "3, 6, 12, 24, ?", and "You pick the answer, then read why. Here it is 48: each number doubles."
  - Button when done: "Do another mix". Otherwise: "Start today's mix".
  - Strip caption with a count: "You finished a set on {count} of the last 14 days." If the count is zero: "Days you finish a set show here, for the last 14 days."
- Skill board (list label "Your four skills"):
  - Each card shows the drill title and blurb from `DRILLS`.
  - Skill state line: "Not tried yet" when nothing is answered; otherwise "Level {n} of 5 · {right} of last {total} right".
  - Suggested badge: "Suggested next: your lowest level" when the skill was tried; "Suggested next: {skill} is new to you" when not tried.
- Footer note: "These train specific skills. They do not measure or raise IQ. Your results are saved to your account and are shared across these four skills, not kept per master subject, because the trainers are the same for everyone."
- Tool directory group headings: "Learn and apply", "Reason it out", "More practice tools". Each tool shows its title, blurb, and "About {n} min." for the exercises.

**States**

- Empty (new person, nothing answered): the "For example" box shows on the Today panel. The strip is still shown as 14 empty days.
- Loading: the page is a server render. No separate loading text is shown in this app. `webui/src/app/(authenticated)/think/layout.tsx` and `page.tsx` have no loading file.
- Error (the practice log cannot be read): the page still renders with the strip hidden. No error text is shown on this page.
- Success: not applicable to this page.

**Actions**

- "Start today's mix" or "Do another mix": opens `/think/daily`.
- Each skill card: opens that drill's page.
- Each tool link: opens that tool. Nothing is confirmed. Nothing is changed.

**Data on this page**

- Saved progress and the practice log are read. See `data.md`.

---

## Page 2: Drill (start screen, question, study step, result)

**Identity**

- Route: `/think/<drill>`, where `<drill>` is `daily`, `pattern-logic`, `spatial`, `numbers`, or `focus-memory`.
- Source: `webui/src/app/(authenticated)/think/[drill]/page.tsx`, with `webui/src/features/gym/think/components/Trainer.tsx`.
- Route group: `(authenticated)` is removed. The URL is `/think/daily` and so on.
- Server component for the page. `Trainer` is a client component.

**Purpose**

- Run one set of questions for one drill and show the result.

**Layout regions**

1. Back and title: the drill title and blurb at the top.
2. Main card: the start screen, the question screen, or the result screen.
3. Status line below the card: the "could not be saved" alert when needed.

**On-screen text**

Source: `webui/src/features/gym/think/components/Trainer.tsx` unless noted.

- Page title (`SetPageTitle`, from `DRILLS`): the drill title, for example "Spatial Trainer".
- Start screen:
  - Skill boxes: skill name (from `SKILL_NAMES`), the state line from `describeSkill`, and a level ladder.
  - Start button: "Start {n} questions" (8 for Daily Mix, 6 for the others).
  - Checkbox (shown for drills with the focus skill): "No time limit on memory questions (I will hide them myself)".
  - Checkbox (shown for drills with the number or focus skill): "Timed mode: show how long maths, estimate and letter-spotting answers take (no countdown)".
  - Footer: "Questions get harder when you do well and easier when you do not. This trains these specific skills. It is not an IQ test."
- Question screen:
  - Progress line: "Question {n} of {total} · {skill} · level {level}".
  - Hint line under the options: "Press 1 to {count} to answer." (hidden on touch-only screens).
  - Option tags: "Correct answer" (after answering, on the right option) and "Your answer" (on the option the person chose when it was wrong).
  - Feedback: "Right." or "Not quite." Followed, in timed mode for maths, estimate, and spot questions, by "Answered in {time}." Then the reason text from the question.
  - Next button: "Next question", or "See result" on the last question.
- Study step (memory questions):
  - "Remember this (hides after {n} seconds)." Or "Remember this." when the untimed option is on.
  - Button: "Hide and answer".
- Typed digit answer (digit memory):
  - Label: "Your digits".
  - Button: "Check".
- Result screen (`SessionResult`):
  - Score line: "Done: {right} of {total} right."
  - Per skill: "{skill}: up from level {a} to {b}." or "eased from level {a} to {b}." or "stayed at level {b}."
  - Timed rows: "Mental maths", "Estimates", "Spotting letters", each with "{right} of {total} right". Then ". No time shown without a right answer." or ", median {time} per right answer (your usual: {time})." or "." 
  - Buttons: "Go again", "Practise {drill title} next" (when a next drill is suggested), "All drills".
  - Disclosure: "Look back at the one you missed" or "Look back at the {n} you missed". Inside: "You were shown", "You answered", "Right answer".
- Alert: "Your latest result could not be saved. You can keep practising."

**States**

- Empty: the start screen shows the four skill boxes with "Not tried yet" and the Start button.
- Loading (saving an answer): the page keeps the question on screen. No loading text is shown for the answer save; the save runs in the background.
- Error (answer not saved): the alert "Your latest result could not be saved. You can keep practising." The question and the score are kept on screen.
- Error (set not saved): the same alert appears on the result screen.
- Success: the result screen, with "Go again", the next-drill link, and "All drills".

**Actions**

- Start: starts a set. Nothing is saved until the first answer.
- An answer option: records the answer in the browser, then saves it. Only one answer counts per question.
- Number key 1 to N: does the same as tapping that option, when focus is inside the question and no text field has focus.
- Typed "Check": checks the typed digits against the answer.
- "Hide and answer": ends the study step early.
- "Next question" / "See result": moves on. "See result" saves the finished set.
- "Go again": starts a new set on the same screen.
- Links on the result screen: go to other drills or the hub. Nothing is undone.

**Data on this page**

- The saved progress (read at page load) and the two untimed and timed switches (kept in this browser). See `data.md`.
