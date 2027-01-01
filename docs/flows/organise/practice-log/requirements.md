# Practice Log: requirements

Status key: Built, Partial, Not built, Unknown. Checks were done by reading the code.

## Functional

1. **PRACTICE-LOG-FR-01** (Built): A session can be logged with date, skill, minutes, type, effort, feel, notes, and a next step.
   - Check: a valid form shows "Saved N min. This week: …" and the session appears at the top of the list.
   - Source: `components/SessionForm.tsx`; `components/SessionList.tsx`; `actions.ts` (`savePracticeSessionAction`).

2. **PRACTICE-LOG-FR-02** (Built): Each session is checked on the server: minutes 1 to 600, effort 1 to 10, feel 1 to 5, a type, a skill name, and a date not in the future.
   - Check: minutes 0 gives "Minutes must be a whole number from 1 to 600."
   - Source: `lib/sessions.ts`; `types.ts` (`LIMITS`).

3. **PRACTICE-LOG-FR-03** (Built): A saved session can be edited and deleted; delete needs two taps.
   - Check: one tap shows "Tap again to delete"; the second removes the session.
   - Source: `components/SessionList.tsx`; `actions.ts` (`deletePracticeSessionAction`).

4. **PRACTICE-LOG-FR-04** (Built): The round timer runs phases and rounds, and sends its minutes to the form.
   - Check: a 5 min preset, run for a while, then Save as session fills Minutes and shows the banner.
   - Source: `components/TimerPanel.tsx`; `lib/timer.ts`; `components/PracticeLogPage.tsx` (`fromTimer`).

5. **PRACTICE-LOG-FR-05** (Built): Insights show this week, the weekly target, streaks, and eight weeks.
   - Check: with a target of 180 minutes and 90 minutes this week, the target card reads "50%".
   - Source: `components/InsightsPanel.tsx`; `lib/insights.ts`.

6. **PRACTICE-LOG-FR-06** (Built): An AI debrief can be made for a session, and is marked as AI-generated.
   - Check: AI debrief adds a card with the "AI-generated" badge and the not-advice note.
   - Source: `components/SessionList.tsx`; `lib/debrief.ts`; `actions.ts` (`debriefPracticeSessionAction`).

7. **PRACTICE-LOG-FR-07** (Built): Sessions are kept per master subject; without an active subject nothing is saved.
   - Check: with no active subject, Save shows "Choose a master subject first from the Learn page."
   - Source: `actions.ts`; `lib/store.ts`.

8. **PRACTICE-LOG-FR-08** (Built): Each saved session adds one Activity log entry, and deleting the session removes it.
   - Check: after save, the Activity log shows "Practice session" for that date.
   - Source: `actions.ts` (`recordActivity`, `removeActivity`).

9. **PRACTICE-LOG-FR-09** (Built): Sessions from My Path do not add a second Activity log entry.
   - Check: a saved id starting with "path-" skips the Activity log write.
   - Source: `actions.ts` (comment and check).

10. **PRACTICE-LOG-FR-10** (Unknown): The layout works on phones.
    - Check: the three tabs and the form at 390 px with no horizontal scroll.
    - Source: class names only; not run.

## Non-functional

- **Privacy and AI transparency**: a debrief sends session notes to a model. The debrief card states it is AI-generated and not advice. Partial: the card does not name the model provider. Source: `components/SessionList.tsx`; `lib/debrief.ts`.
- **Accessibility**: tabs, labelled chart bars, a labelled progress bar, a table with a caption, and a screen-reader line for timer phases. Built. Source: `InsightsPanel.tsx`, `TimerPanel.tsx`.
- **Retention**: sessions are capped at 3000 per subject. Built. Source: `types.ts` (`maxSessionsPerSubject`).
- **Language**: English text. Built.
