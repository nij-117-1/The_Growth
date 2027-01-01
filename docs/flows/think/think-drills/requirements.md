# Think Drills: requirements

Status meanings: Built (in the code), Partial (in the code with a known gap), Not built, Unknown (not confirmed in the code).

## Functional

- **THINK-DRILLS-FR-01**: The hub lists the four single-skill drills as cards, and Daily Mix as the "Today" panel.
  - Status: Built.
  - Acceptance check: open `/think`; the four cards and the Today panel show the titles "Pattern and Logic", "Spatial Trainer", "Number Sense", "Focus and Memory", and "Daily Mix".
  - Source: `webui/src/features/gym/think/components/ThinkHub.tsx`; `webui/src/features/gym/think/lib/drills.ts`.
- **THINK-DRILLS-FR-02**: Each set has a fixed length: 8 questions for Daily Mix, 6 for the others.
  - Status: Built.
  - Acceptance check: start each drill; the start button reads "Start 8 questions" or "Start 6 questions".
  - Source: `webui/src/features/gym/think/lib/drills.ts`; `Trainer.tsx`.
- **THINK-DRILLS-FR-03**: Questions take the drill's skills in turn.
  - Status: Built.
  - Acceptance check: in Daily Mix, the skill label on questions 1 to 4 is a different skill each time, then repeats.
  - Source: `webui/src/features/gym/think/lib/drills.ts` (`buildQuestion`).
- **THINK-DRILLS-FR-04**: Two right answers in a row raise the level of a skill by one; one wrong answer lowers it by one; levels stay between 1 and 5.
  - Status: Built.
  - Acceptance check: answer two questions of one skill right at level 1; the level on the next question reads "level 2".
  - Source: `webui/src/features/gym/think/lib/progress.ts` (`record`).
- **THINK-DRILLS-FR-05**: Memory questions show the thing to remember, then hide it after a set time, unless the untimed option is on.
  - Status: Built.
  - Acceptance check: start Focus and Memory with the untimed option off; the text "Remember this (hides after {n} seconds)." shows and the study step ends by itself.
  - Source: `webui/src/features/gym/think/components/QuestionParts.tsx` (`Study`).
- **THINK-DRILLS-FR-06**: Timed mode records answer times for maths, estimate, and letter-spotting questions only.
  - Status: Built.
  - Acceptance check: turn on timed mode in Number Sense, answer a maths question right; the result line shows "Answered in {time}.".
  - Source: `webui/src/features/gym/think/lib/types.ts` (`TIMED_KINDS`); `Trainer.tsx`.
- **THINK-DRILLS-FR-07**: Number keys 1 to N answer the question when focus is in the question card.
  - Status: Built.
  - Acceptance check: press 2 on a question with at least two options; that option is marked as the answer or as wrong.
  - Source: `webui/src/features/gym/think/components/Trainer.tsx` (`onKey`).
- **THINK-DRILLS-FR-08**: A finished set is saved once: one practice-log entry for the set, and one dated result.
  - Status: Built.
  - Acceptance check: finish a set; one "set:<drill>" entry appears in the practice log and one result appears in the results store.
  - Source: `webui/src/features/gym/think/actions.ts` (`finishDrillAction`).
- **THINK-DRILLS-FR-09**: The hub suggests the skill to practise next.
  - Status: Built.
  - Acceptance check: after one set on one skill, the other skill's card shows "Suggested next: ... is new to you".
  - Source: `webui/src/features/gym/think/lib/hub.ts` (`suggestSkill`).
- **THINK-DRILLS-FR-10**: A result that cannot be saved shows an alert, and the set can go on.
  - Status: Built.
  - Acceptance check: with the save action failing, the alert "Your latest result could not be saved. You can keep practising." shows, and the next question still opens.
  - Source: `Trainer.tsx`; `actions.ts`.
- **THINK-DRILLS-FR-11**: At the end of a set, missed questions can be reviewed in a list.
  - Status: Built.
  - Acceptance check: miss one question; the result shows "Look back at the one you missed"; opening it shows "You answered" and "Right answer".
  - Source: `webui/src/features/gym/think/components/SessionResult.tsx`.
- **THINK-DRILLS-FR-12**: The hub shows a 14-day strip of days on which a set was finished.
  - Status: Built.
  - Acceptance check: finish a set today; the last square of the strip is filled and the caption reads "You finished a set on 1 of the last 14 days.".
  - Source: `ThinkHub.tsx`; `webui/src/features/gym/think/lib/hub.ts` (`setDays`).
- **THINK-DRILLS-FR-13**: The two exercises (Argument Checker and Problem Solving Lab) are linked from the hub.
  - Status: Built (link). Their behaviour is Unknown in this app and is documented in the shared gym exercises.
  - Acceptance check: the hub shows "Argument Checker" and "Problem Solving Lab" and each link goes to `/gym/x/<id>`.
  - Source: `webui/src/features/gym/think/exercises.ts`; `ThinkHub.tsx`.
- **THINK-DRILLS-FR-14**: An unknown drill name shows the not-found page.
  - Status: Built.
  - Acceptance check: open `/think/unknown`; the not-found page shows.
  - Source: `webui/src/app/(authenticated)/think/[drill]/page.tsx`.

## Non-functional

- **THINK-DRILLS-NFR-01**: Results are saved to the signed-in account only. The owner comes from the server session, not the browser.
  - Status: Built.
  - Acceptance check: the server actions call `validateIdentity()` before any write.
  - Source: `webui/src/features/gym/think/actions.ts`; `webui/src/features/gym/think/lib/store.ts`.
- **THINK-DRILLS-NFR-02**: Touch targets are at least 44px on phones and tablets for links and buttons.
  - Status: Partial. Code sets `min-h-11` and `h-11` on the main controls. Not measured at phone width.
  - Acceptance check: measure the hub links and the Start and answer buttons at a phone width.
  - Source: `webui/src/app/(authenticated)/think/layout.tsx`; `ThinkHub.tsx`; `Trainer.tsx`.
- **THINK-DRILLS-NFR-03**: Text does not claim to measure intelligence.
  - Status: Built.
  - Acceptance check: the hub note and the start screen footer both say the drills do not measure or raise IQ.
  - Source: `ThinkHub.tsx`; `Trainer.tsx`.
- **THINK-DRILLS-NFR-04**: Keyboard users can reach every control, and each has a visible focus ring.
  - Status: Built in the code. Not run with a keyboard in a browser.
  - Acceptance check: tab through the hub and a drill; each control shows a ring.
  - Source: `ThinkHub.tsx` (`FOCUS`); `Trainer.tsx`.
