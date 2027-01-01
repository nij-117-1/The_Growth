# Boxing Coach: architecture

## Parts

- **Page** (`webui/src/app/(authenticated)/wellbeing/martial-arts/page.tsx`): sets the title "Boxing Coach | Wellbeing" and renders the page with its data loaded on the server (`dynamic = "force-dynamic"`). `loading.tsx` and `error.tsx` give the loading and error screens. The Wellbeing area layout is in `wellbeing/layout.tsx`.
- **Page component** (`webui/src/features/practice/martial-arts/components/MartialArtsPage.tsx`): the header, the safety note, the next-step card, today's session (check-in or plan), the completion form, and the technique path. Client component.
- **Components** (same folder):
  - `SafetyNote.tsx`: the permanent safety and scope lines.
  - `SessionCheckIn.tsx`: the pain check, the "Where does it hurt?" field, the symptom check box, and the minutes.
  - `SessionPlanView.tsx`: the plan (warm-up, blocks with self-checks, cool-down), and the source badge ("AI-generated" or "Basic plan").
  - `CompleteSession.tsx`: effort, feel, and the note.
  - `TechniquePath.tsx`: the stages and techniques, with cues, mistakes, drill, pass test, and the pass button.
  - `NextStep.tsx`: "Your next step" and its progress bar.
  - `shared.ts`: small shared helpers.
- **Server actions** (`webui/src/features/practice/martial-arts/actions.ts`): `loadMartialArtsAction`, `makeSessionAction`, `completeSessionAction`, `setPassedAction`. Each checks sign-in, the active subject, and its input again.
- **Page data** (`lib/page-data.ts`, `lib/data.ts`): builds the page view from the curriculum, the progress, and today's plan.
- **Curriculum** (`lib/curriculum.ts`): the fixed list of stages and techniques, in teaching order. Each technique has cues, mistakes, one drill, one pass test, and the techniques it requires.
- **Pure rules**:
  - `lib/progress.ts`: technique status (locked, ready, drilling, passed), recording drills, and setting a pass (a pass needs the requirements passed and at least one drill).
  - `lib/plan.ts`: the pain and minutes rules, the red-flag and sharp-pain messages, the basic plan built by fixed rules, and the cleaning of AI output.
  - `lib/generate.ts`: the server-only AI planner.
  - `lib/next-step.ts`: the "next step" choice.
  - `lib/store.ts`: reads and writes the coach record per master subject (under a lock).
- **Shared types** (`types.ts`): technique, curriculum, progress, plan, and the limits (pain, minutes, rounds, work and rest seconds, note length).

## Server and browser split

- The server decides what is allowed today. It checks the pain level and the symptom flag, refuses sharp pain and red flags, builds the plan, and records completion. The browser shows what it returns.
- The browser disables the check-in button for sharp pain when a session is already open, and shows the matching message; the server repeats the check.
- The AI plan is produced on the server. If it fails, the server returns the fixed "Basic plan" instead.
- The completion writes the drills and the log entries in the same action. The Practice Log write happens first, so a failed write leaves the plan open and a retry works.

## Request path

```text
Make today's session (SessionCheckIn)
  → makeSessionAction({ pain, painWhere, minutes, redFlag })   [server action]
  → checkMakeInput: red flag or sharp pain → refused (and an unfinished plan is removed)
  → reporting pain removes an unfinished pain-free plan first
  → readSessions(username, scope)      [Practice Log, active subject]
  → generatePlan(request, recent)      [lib/generate.ts]
      → getLlmForCurrentUser()
      → runStructured (learning runner, with master subject context)
      → on failure: buildBasicPlan (fixed rules)
  → saves the plan in the coach record
  → page shows the plan

I did it (CompleteSession)
  → completeSessionAction({ planId, effort, feel, note })
  → checks: plan exists and is open; effort 1 to 10; feel 1 to 5; note up to 500 characters
  → if subject is a boxing subject or has progress: updateSessions (Practice Log) with a fixed id
  → recordActivity(... "Boxing session", area body)
  → updateState: recordDrill for each block's technique; plan marked completed
  → page refreshes

I passed this (TechniquePath)
  → setPassedAction(techniqueId, passed)
  → setPassed(curriculum, progress, id, passed, now)
      → refuses a locked technique, and a pass with no drill yet
  → saves progress
```

## Connections to other apps

- **Practice Log**: the planner reads its recent sessions. Completion can write a session there (see [Practice Log](../../organise/practice-log/data.md)).
- **Activity log**: each completed session adds a "Boxing session" entry under the body area.
- The coach does not read Memory or Learning data.

## AI and external calls

- **What runs on the server**: the plan model call in `generate.ts`, through the signed-in user's model configuration (`getLlmForCurrentUser()`), using the learning runner. Because this is a learning feature, the active master subject is added to the model's hidden context.
- **What user data is sent**:
  - a random variety seed;
  - the minutes available;
  - today's pain level and where it hurts (or "place not given");
  - the techniques that are allowed now, with their status and progress;
  - the six most recent Practice Log sessions (date, focus, effort, notes, and next-time note);
  - the master subject context (name, and any goal, level, hours, equipment, and constraints the profile holds).
- **What comes back**: an introduction, warm-up steps, blocks (technique, rounds, work and rest seconds, instructions, and a self-check), and cool-down steps. The server cleans the output; unsafe or unknown values fall back to the basic plan's parts.
- **On failure**: the plan is the fixed "Basic plan", and the page says "The AI was unavailable, so this plan was built from fixed rules."
- **Disclosure**: the plan view says "Written by AI, so it can be wrong. Skip anything that does not feel right." when the source is AI. The safety note says it cannot see you train and asks for a doctor's advice with certain conditions.
- **eu-compliance-review applies**: pain locations, symptoms, and session notes (health-related data) go to a model. Check the notice, the retention of the plan, and the handling of health data before release.
