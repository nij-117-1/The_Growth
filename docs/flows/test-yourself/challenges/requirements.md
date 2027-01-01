# Challenges: requirements

Status meanings: **Built** (the code does it, read in source); **Partial**; **Not built**; **Unknown** (the code does not settle it). Nothing was run in a browser.

## Functional requirements

- **CHALLENGES-FR-01** (Built): The person can get 1 to 5 challenges for a topic, sized to type, level, time and count.
  - Acceptance: with topic "SQL joins", type Solve a problem, level Beginner, 30 minutes and 3 challenges, the result shows up to 3 challenge cards with titles, tasks, criteria and hints.
  - Source: `ChallengeForm.tsx`; `giveChallenges` in `webui/src/features/learning/challenges/actions.ts`; `challengeGiverSchema` in `lib/schema.ts`; `lib/validate.ts` (`clampCount`).
- **CHALLENGES-FR-02** (Built): "Give challenges" needs a topic.
  - Acceptance: with an empty topic the button is disabled and the hint "Add a topic or skill to enable Give challenges. Try:" shows with three example topics.
  - Source: `ChallengeForm.tsx` (`topicBlank`); `ChallengesPage.tsx` (`disabled`).
- **CHALLENGES-FR-03** (Built): The person can check an answer against the success criteria, and see each criterion as met or not.
  - Acceptance: "Check my answer" shows "Passed" or "Not there yet", each criterion with "Met: " or "Not met: ", a summary and a next step.
  - Source: `AnswerPanel.tsx`; `checkChallengeAnswer` in `actions.ts`; `answerCheckSchema` in `lib/schema.ts`.
- **CHALLENGES-FR-04** (Built): A pass marks the challenge done and offers a harder batch.
  - Acceptance: after a pass, "Passed. Ready for the next step up?" shows with "New batch at [next level]" (not shown at the top level); the challenge's done mark is set.
  - Source: `AnswerPanel.tsx` (`harderLevel`); `hooks/useChallengeGiver.ts` (`done: true` on pass); `lib/levels.ts` (`nextLevel`).
- **CHALLENGES-FR-05** (Built): A fail is not penalised; the person can check again and open hints.
  - Acceptance: a fail shows "Not there yet" with "Check again", and the Hints panel remains available. No challenge is removed.
  - Source: `AnswerPanel.tsx`; `ChallengeResults.tsx` (Hints disclosure).
- **CHALLENGES-FR-06** (Built): Ticked and answered challenges are kept when a new batch is made; others are replaced.
  - Acceptance: tick one challenge and answer another, press "New challenges": both stay, and the note reads "Ticked and answered challenges stay. The rest are replaced.".
  - Source: `lib/kept.ts` (`mergeKept`); `hooks/useChallengeGiver.ts` (`setAnswer` sets kept).
- **CHALLENGES-FR-07** (Built): The Kept tab lists kept challenges with a done mark, minutes spent and a status line.
  - Acceptance: the tab title shows "Kept (N)"; the line reads "N of M done" and, with minutes, " · X min spent".
  - Source: `ChallengesPage.tsx` (tabs); `KeptChallenges.tsx`.
- **CHALLENGES-FR-08** (Built): Minutes spent are recorded as whole minutes from 0 to 1440.
  - Acceptance: entering 25 stores 25; entering a number above 1440 is capped.
  - Source: `lib/kept.ts` (`toMinutesSpent`, `MAX_MINUTES_SPENT`).
- **CHALLENGES-FR-09** (Built): Kept challenges can be copied or downloaded as Markdown.
  - Acceptance: "Copy Markdown" copies the list with its heading "# Kept challenges: [topic]"; "Download .md" saves `[topic slug]-kept.md`.
  - Source: `lib/export.ts` (`keptToMarkdown`, `keptFileName`).
- **CHALLENGES-FR-10** (Built): Drafts are saved per skill, and nothing is saved without an active skill.
  - Acceptance: with no active skill, the notice "No skill is active, so this draft and your kept challenges will not be saved." shows; with a skill, the form survives a reload.
  - Source: `lib/store.ts` (`readChallengeDraft`, `writeChallengeDraft`); `hooks/useChallengeGiver.ts` (`noSkill`); `ChallengesPage.tsx`.
- **CHALLENGES-FR-11** (Built): A failed load never overwrites the saved draft.
  - Acceptance: when the draft fails to load, the message "Your saved challenges could not be loaded, so nothing will be saved. Reload the page to try again." shows and saves stop.
  - Source: `hooks/useChallengeGiver.ts` (`LOAD_FAILED`, save only after load).
- **CHALLENGES-FR-12** (Built): The form can be reset, with two taps when there is content.
  - Acceptance: "Reset" shows "Tap again to reset" on the first tap and clears the form, result and kept challenges on the second within 4 seconds.
  - Source: `ChallengesPage.tsx` (`onReset`, `RESET_CONFIRM_MS`); `hooks/useChallengeGiver.ts` (`reset`).
- **CHALLENGES-FR-13** (Built): A batch can be made at a harder level, and the form shows that level.
  - Acceptance: "New batch at Intermediate" sets the level in the form and makes a batch at that level.
  - Source: `ChallengesPage.tsx` (`harder.onRun`); `hooks/useChallengeGiver.ts` (`give` with overrides).
- **CHALLENGES-FR-14** (Built): The output is labelled AI-generated, and the data sent is stated.
  - Acceptance: "AI-generated. Check each challenge before you rely on it." shows under the result; "AI check of what you wrote. It does not run code, and it can be wrong." shows under each check.
  - Source: `ChallengesPage.tsx`; `AnswerPanel.tsx`.
- **CHALLENGES-FR-15** (Built): Answers are limited to 6000 characters, and topic to 200.
  - Acceptance: the answer box stops at 6000 characters (`maxLength`), and over-long input returns "Keep your answer under 6000 characters." from the server check.
  - Source: `AnswerPanel.tsx` (`maxLength={ANSWER_MAX}`); `actions.ts` (`CheckInputSchema`); `lib/validate.ts`.
- **CHALLENGES-FR-16** (Partial): Ticked state can be removed from a challenge that has an answer. Un-ticking an answered challenge is allowed by the code, but the answer still stays in the draft and the challenge is dropped at the next batch. Not tested.
  - Source: `hooks/useChallengeGiver.ts` (`toggleKept`, `setAnswer`); `lib/kept.ts`.

## Non-functional requirements

- **CHALLENGES-NFR-01** (Built): Touch targets are at least 44 pixels on phones, tablets and landscape phones.
  - Source: `ChallengeForm.tsx` (`max-md:min-h-11`, `h-11`); `layout.tsx` (`TOUCH_SIZES`).
- **CHALLENGES-NFR-02** (Built): Field text is 16 pixels on phones and tablets.
  - Source: `layout.tsx`.
- **CHALLENGES-NFR-03** (Built): Status and errors are announced.
  - Acceptance: "Checking your answer" is in a hidden live line; errors use `role="alert"`; the Kept status line is `role="status"`.
  - Source: `AnswerPanel.tsx`; `KeptChallenges.tsx`.
- **CHALLENGES-NFR-04** (Built): The model key and the model calls stay on the server.
  - Source: `actions.ts` (`"use server"`, `getLlmForCurrentUser`); `lib/store.ts` (server only).
- **CHALLENGES-NFR-05** (Partial): Retention. Drafts are kept until reset or removed outside this app. No time limit was found (Unknown).
  - Source: `lib/store.ts`; `webui/src/features/user-data/lib/user-data-store.ts`.
- **CHALLENGES-NFR-06** (Unknown): Language. All on-screen text is English in the source; no setting for other languages was found.
