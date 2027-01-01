# Work, money and Promise Land

- **Area:** career, interview, projects, the money practice month and the old Promise Land address. Routes: `/money/practice`, `/promise-land`, `/work/career`, `/work/career/choose`, `/work/career/cv`, `/work/interview`, `/work/projects`, `/work/projects/generate`.
- **Common changes:**
  - Only the interview and projects are training apps. The other pages are tools. They get no Finish panel, skill switch or Practice/Test switch.
  - No merge is approved. Every Decision cell in `../MERGE_DECISIONS.md` is empty today.
  - The career and money tabs are link rows (`CareerShell`, `MoneyShell`, `PracticeTabs`). Keep them unless a merge is approved.
  - Career data is shared across all skills. Saved projects belong to one skill. Keep both as they are.
  - A failed read or save says so and keeps typed input. The pages mostly do this today.

## /money/practice — Money Practice Month

- Today: one invented month in five choices, with three balances and a statement. No AI. "Undo last choice" and "Play again".
- Code: `app/(authenticated)/money/practice/page.tsx`, `app/(authenticated)/money/layout.tsx`, `features/money/components/PracticeMonth.tsx`, `PracticeTabs.tsx`, `features/money/actions.ts`, `features/money/lib/practice.ts`.
- Loop: Practise.
- XP: today a finished month records "Practice money month", proof `session`, area `life`, key `money-practice:<day>`, once a day. It should give none: money is logged but gives no XP (D6).
- Skill: skill switch no. Practice/Test no.
- Merge: G32, only if approved. Home would be `/personal/money-first-step`.
- Change:
  - [ ] Add `scored: false` to the entry in `finishPracticeAction`. Older days keep their XP.
  - [ ] Keep the key, so playing again the same day stays one entry.
  - [ ] Add `data-calm` to the page or to `money/layout.tsx`.
  - [ ] Change the saved message to "Saved." No XP, quest words or congratulations.
  - [ ] Undo keeps working. It costs nothing, because nothing is scored.
  - [ ] Only if G32 is approved: make it a tab with a redirect, and keep the two tab lists in step until then.
- Design: calm variant (DESIGN.md section 3). No Finish panel. Keep the current layout: statement beside the choice on desktop, balances above the choice on a phone.
- Step: S02 for `scored: false` (its card names budget only, see open questions). W08 for calm and the merge.
- Done when: a finished month adds one log entry worth 0 XP. A second run that day adds nothing.

## /promise-land — Old Promise Land address: no change (redirects to `/tasks/promise-land`)

## /work/career — Job-ready board

- Today: one "Next step" card, jobs with their skills, applications by stage, and links to practise. A pasted advert can be read by AI and is not saved.
- Code: `app/(authenticated)/work/career/page.tsx`, `features/career/components/Targets.tsx`, `Applications.tsx`, `features/career/actions.ts`, `features/career/lib/job-board.ts`, `board.ts`.
- Loop: Plan.
- XP: "Job application", proof `self`, area `life`, key `application:<id>`, when the status is not "saved". 5 XP within the daily self cap. Moving it back to "saved" or deleting it removes the entry. Jobs, skills and the CV record nothing.
- Skill: skill switch no. Practice/Test no.
- Merge: G28, home, only if approved.
- Change:
  - [ ] "Mock interview from these notes" shows only when "asked" or "hard" notes exist. Keep it, and make sure `?application=` survives any move to tabs (`Applications.tsx`).
  - [ ] "Practise with ..." links carry the job skill as `?topic=`, at most 200 characters (`Targets.tsx`, `lib/board.ts` `toolFor`). Never put notes or company text in the address.
  - [ ] A failed activity write must not make a saved application look failed (`saveApplicationAction` awaits it without a catch).
  - [ ] Only if G28 is approved: tabs with `ToolTabsHub` for board, CV, Interview and Get known, with redirects.
- Design: tool page. Keep the next-step card first and the side column on desktop, one column on a phone.
- Step: W07 for the merge and handoff.
- Done when: an application moved to "Applied" logs once, and back to "saved" removes it.

## /work/career/choose — Choose a skill

- Today: interests, weekly hours and spend give three ideas with a one-week trial each. No AI. Nothing is saved.
- Code: `app/(authenticated)/work/career/choose/page.tsx`, `features/career/components/Chooser.tsx`, `features/career/lib/chooser.ts`, `chooser-view.ts`.
- Loop: Plan.
- XP: none. Nothing is finished and nothing is saved.
- Skill: skill switch no. Practice/Test no.
- Merge: G02, only if approved. It would become the empty state of `/skills`.
- Change:
  - [ ] Add one link from an idea to adding it as a skill, through the Skill Guide once it exists. It proposes, the person confirms.
  - [ ] Only if G02 is approved: move `Chooser` to the `/skills` empty state, redirect this address and remove its tab from `CareerShell`.
- Design: tool page, no change to the layout.
- Step: S06A for the Skill Guide link, S08 for the merge.
- Done when: choosing an idea never adds a skill without a confirm.

## /work/career/cv — My CV

- Today: a form built from the person's own facts, a live preview, copy and download. Work lines come from Get known and achieved milestones. No AI.
- Code: `app/(authenticated)/work/career/cv/page.tsx`, `features/career/components/CvBuilder.tsx`, `features/career/lib/evidence.ts`, `cv-view.ts`.
- Loop: none. It is a tool that shows proof.
- XP: none. Saving a CV is not practice.
- Skill: skill switch no. Practice/Test no.
- Merge: G28, only if approved.
- Change:
  - [ ] Only if G28 is approved: make it a tab. Keep the unsaved-changes guard when switching tabs.
  - [ ] Otherwise no change.
- Design: tool page.
- Step: W07, only for the merge.
- Done when: saved CV data opens unchanged at the old address or its redirect.

## /work/interview — Interview Simulator

- Today: setup, then one AI question at a time with a score out of 10 and a stronger answer, then a report. The session is kept in the browser. A finished report is saved only to a candidate profile.
- Code: `app/(authenticated)/work/interview/page.tsx`, `features/practice/interview/components/pages/InterviewPage.tsx`, `results/InterviewReport.tsx`, `hooks/useInterviewSession.ts`, `actions/index.ts`, `actions/profiles.ts`.
- Loop: Practise.
- XP: today "Mock interview", proof `session`, area `life`, key `interview:<start time>`, 20 XP, only when saved to a profile. With no profile nothing is logged. New: proof `measured` with difficulty and an AI result, judge `ai`.
- Skill: skill switch yes, with subskill. Practice/Test no for now (see open questions).
- Merge: G28, only if approved. K01 does not list it.
- Change:
  - [ ] Record every finished interview, with or without a profile, once per session id. Add a small server action with a fixed label. The client sends no XP and no log entry.
  - [ ] Grade with the shared judge (S04A) from the finished answers. Do not let the per-question review decide XP. The AI gives rule results, and code gives the XP.
  - [ ] The questions and answers live only in the browser, so the action takes them as input, checks their size and treats them as data.
  - [ ] Fix the difficulty from the setup level before the first question, never after.
  - [ ] "Score again" on an edited answer in `ReviewStage.tsx` is another try. Label it "Try again (fewer XP)" and count it as help.
  - [ ] Show the Finish panel above the report (`InterviewReport.tsx`). Next step: "Practise my weak areas", else the next open quest. Keep one filled button.
  - [ ] Write a learning note: topic and at most one weak point. No answer text, no company name.
  - [ ] Accept `?topic=` as the starting focus or job title, next to `?application=`.
  - [ ] Add the skill switch with its subskill choice. In General mode send no skill. The skill picks the topic, not the judge's rules.
- Design: Training app template and Finish panel, labelled "Judged by AI". Keep the form beside the session on desktop and the stacked view on a phone.
- Step: W07, after S04A to S04D.
- Done when: a finished interview without a profile logs once. Saving to a profile later adds no second entry. With the AI down the person still gets 20 XP and keeps the report.

## /work/projects — Project Recommender

- Today: three tabs. My Projects (`?tool=mine`) tracks saved projects, Generate (`?tool=generate`) asks the AI for ideas, Blueprint (`?tool=blueprint`) writes one spec. `?tool=ideas` redirects to Generate.
- Code: `app/(authenticated)/work/projects/page.tsx`, `features/learning/projects/` (`components/pages/ProjectsHubPage.tsx`, `ProjectGeneratorPanel.tsx`, `SavedProjectCard.tsx`, `actions/saved.ts`), `features/learning/guides/components/pages/ProjectBlueprintPage.tsx`, `features/agent-builder/prebuilt/agents/learning/projects.ts`.
- Loop: Practise.
- XP: none today, even when a project is marked done. New: one entry when a project becomes done, key `project:<id>`, proof `session`, 20 XP. Generating, saving and commenting give nothing.
- Skill: the project already belongs to the active skill. No skill switch on My Projects. Skill switch yes with subskill on Generate and Blueprint. Practice/Test no.
- Merge: none (K01).
- Change:
  - [ ] Record in `updateSavedProjectAction` when the status becomes done, with the skill stored on the project. Remove the entry when it moves away from done.
  - [ ] Do the same from the project agent's update tool, with the same key.
  - [ ] Keep the entry when a finished project is deleted, as for finished tasks (S01).
  - [ ] Show the Finish panel on the card after "Done". Next step: the next project, else the next open quest.
  - [ ] Accept `?topic=` to fill the Generate topic and the Blueprint focus.
  - [ ] A topic matched to a subskill is a theme only. It moves no stage.
- Design: tabs page as now, Finish panel in place on the card. One column on a phone.
- Step: W06. The agent tool has no step yet (S01A does not own that file).
- Done when: marking done on screen or in chat gives one entry. Undoing it removes the entry. A repeat gives no second one.

## /work/projects/generate — Old Generate address: no change (redirects to `/work/projects?tool=generate`)

## Open questions

- D6: the practice month logs scored XP today. S02 lists budget but not the practice month. It is a game-like exercise about money, so should it really give 0 XP? This guide assumes 0.
- A job application is logged under `life` and gives 5 XP. It is assumed not to count as "money" under D6.
- The Interview has a duration setting but its clock is in the browser. Should `loop.ts` give it Test mode with a server clock? W07 adds the switch only where `loop.ts` says so.
- The interview level and each AI question have difficulty words. Which one sets the entry's difficulty? This guide assumes the setup level, mapped in S04D.
- Projects have no area in the rules. `craft` or `life`? A done project is also a self-report with no check, so is `session` right, or `self`?
- G02 includes `/work/career/choose`, but the Career tabs and the Career starter pack include it too. If G02 is approved, what replaces it there?
- The Career starter pack (`features/skill-workspace/lib/starter-packs.ts`) has no Prove app, and S06A requires one.
- The Interview Coach agent (S11A) and the Simulator would both record an interview. Confirm they are separate pieces of work.
