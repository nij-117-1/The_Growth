# Boxing Coach: requirements

Status key: Built, Partial, Not built, Unknown. Checks were done by reading the code.

## Functional

1. **BOXING-COACH-FR-01** (Built): Today's session is made from the minutes, the pain check, and the unlocked techniques.
   - Check: with pain "none" and 20 minutes, "Make today's session" shows a plan with blocks and a cool-down.
   - Source: `components/SessionCheckIn.tsx`; `actions.ts` (`makeSessionAction`); `lib/plan.ts`; `lib/generate.ts`.

2. **BOXING-COACH-FR-02** (Built): Sharp pain and red flags stop training for the day.
   - Check: "sharp" shows "No training today. Sharp pain means rest. If it persists or gets worse, see a doctor."; ticking the symptoms box shows the "Stop: no training today." message.
   - Source: `lib/plan.ts` (`checkMakeInput`, `SHARP_PAIN_MESSAGE`, `RED_FLAG_MESSAGE`); `SessionCheckIn.tsx`.

3. **BOXING-COACH-FR-03** (Built): A plan is only made with a valid minutes choice (10, 20, 30, or 45).
   - Check: the choice set is exactly those four values.
   - Source: `types.ts` (`SESSION_MINUTES`); `SessionCheckIn.tsx`.

4. **BOXING-COACH-FR-04** (Built): If the AI is unavailable, a "Basic plan" is built from fixed rules.
   - Check: the plan shows the badge "Basic plan" and the note "The AI was unavailable, so this plan was built from fixed rules."
   - Source: `lib/generate.ts` (fallback); `components/SessionPlanView.tsx`.

5. **BOXING-COACH-FR-05** (Built): The technique path unlocks techniques in order; a technique with unpassed requirements is locked.
   - Check: "Jab, cross" shows "Pass first: …" until its requirements are passed.
   - Source: `lib/progress.ts` (`buildTechniqueViews`); `components/TechniquePath.tsx`.

6. **BOXING-COACH-FR-06** (Built): A technique can be passed only after it has been drilled in a finished session.
   - Check: a "Ready" technique shows "Drill it in a finished session before you can pass it." and its button is disabled.
   - Source: `components/TechniquePath.tsx` (button condition); `lib/progress.ts` (`setPassed`).

7. **BOXING-COACH-FR-07** (Built): A pass can be undone.
   - Check: a passed technique shows "Undo pass".
   - Source: `components/TechniquePath.tsx`; `actions.ts` (`setPassedAction`).

8. **BOXING-COACH-FR-08** (Built): Completing a session records the drills and the effort and feel, and adds an Activity log entry.
   - Check: after "I did it", the plan shows as done, the drilled techniques' counts rise, and the Activity log has "Boxing session".
   - Source: `actions.ts` (`completeSessionAction`); `lib/progress.ts` (`recordDrill`).

9. **BOXING-COACH-FR-09** (Built): A completion can add a session to the Practice Log, only for a boxing subject or a subject that already has progress.
   - Check: for a subject named "Boxing", the Practice Log gains one session; for an unrelated subject with no progress, it does not.
   - Source: `actions.ts` (`completeSessionAction`).

10. **BOXING-COACH-FR-10** (Built): The coach record is kept per master subject.
    - Check: records for other subjects are left as stored when this subject changes.
    - Source: `lib/store.ts` (`updateState`, `belongs`).

11. **BOXING-COACH-FR-11** (Built): The safety note is always shown.
    - Check: the note beginning "This teaches boxing movement. It does not prepare you to defend yourself" appears on every page state.
    - Source: `components/SafetyNote.tsx`; `MartialArtsPage.tsx`.

12. **BOXING-COACH-FR-12** (Unknown): The AI plan is safe for the pain reported.
    - Check: a mild-pain plan avoids loading the painful area; not tested against real model output.
    - Source: `lib/generate.ts` (mild rules); `lib/plan.ts`.

13. **BOXING-COACH-FR-13** (Unknown): Layout works on phones.
    - Check: the pain and minute choices at 390 px with no horizontal scroll.
    - Source: class names only; not run.

## Non-functional

- **Safety and scope**: the app does not teach self-defence or sparring and cannot see the learner train; stated in the note. Built. Source: `SafetyNote.tsx`.
- **Privacy and AI transparency**: pain location, symptoms, and notes go to a model for plans. The plan view says AI output can be wrong. Partial: the check-in screen does not say that pain details go to the AI. Source: `SessionPlanView.tsx`; `SessionCheckIn.tsx`; `lib/generate.ts`.
- **Accessibility**: fieldsets and legends for choices; errors use alert role; labelled stage and path regions. Built. Source: `SessionCheckIn.tsx`, `TechniquePath.tsx`.
- **Retention**: progress is kept until the user removes the subject's data; no automatic cleanup found. Unknown.
- **Language**: English text. Built.
