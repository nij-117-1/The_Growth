# Job board: requirements

Status meanings: Built (in the code), Partial (in the code with a known gap), Not built, Unknown (not confirmed in the code).

## Functional

- **JOBBOARD-FR-01**: The person can add a job by its title, and the title is required.
  - Status: Built.
  - Acceptance check: with an empty title, "Add job" shows "Name the job you want."; with a title, the page shows "Added {job}. Next, add the skills its advert asks for."
  - Source: `webui/src/features/career/components/Targets.tsx`; `webui/src/features/career/types.ts` (`TargetSchema`).
- **JOBBOARD-FR-02**: A job keeps up to 8 jobs and 30 skills each.
  - Status: Built.
  - Acceptance check: a ninth job returns "You can keep up to 8 jobs. Delete one first."
  - Source: `webui/src/features/career/types.ts` (`CAREER_LIMITS`); `webui/src/features/career/actions.ts` (`put`).
- **JOBBOARD-FR-03**: Each skill has a status of Can show, Learning or Missing, and the person can change it.
  - Status: Built.
  - Acceptance check: the status menu for a skill lists "Can show", "Learning", "Missing"; choosing "Can show" shows a proof box.
  - Source: `webui/src/features/career/components/Targets.tsx`; `webui/src/features/career/types.ts` (`SKILL_STATUS`).
- **JOBBOARD-FR-04**: The page shows how many skills of a job the person can show, as "{shown} of {total} skills you can show".
  - Status: Built.
  - Acceptance check: a job with 2 skills, one marked Can show, reads "1 of 2 skills you can show".
  - Source: `webui/src/features/career/lib/job-board.ts` (`skillProgress`); `Targets.tsx`.
- **JOBBOARD-FR-05**: The Next step card gives one next action, in a fixed order: name a job, add its skills, open a practice tool for an open skill, fill in the CV, finish one mock interview.
  - Status: Built.
  - Acceptance check: on an empty board the card reads "Name the job you want." with "Add a job"; with one job and no skills it reads "Add the skills the job asks for."
  - Source: `webui/src/features/career/lib/job-board.ts` (`nextStep`).
- **JOBBOARD-FR-06**: The "things left to do" list shows the open items behind the Next step.
  - Status: Partial.
  - Acceptance check: the list appears only when more than one item is left; it is worked out from the first job only.
  - Source: `webui/src/features/career/lib/board.ts` (`leftToDo`); `webui/src/app/(authenticated)/work/career/page.tsx` (`doc.targets[0]`).
- **JOBBOARD-FR-07**: A skill can be filled from a pasted job advert by AI. The result is a list the person checks, and the advert is not stored.
  - Status: Built.
  - Acceptance check: an advert of fewer than 40 characters shows "Paste the whole job advert."; a valid advert adds up to 12 skills and shows "Skills read by AI model: … Check them before you rely on them."
  - Source: `webui/src/features/career/actions.ts` (`advertSkillsAction`); `Targets.tsx`.
- **JOBBOARD-FR-08**: Applications are tracked in five stages: Saved, Applied, Interview, Offer, Closed, with a count for each stage.
  - Status: Built.
  - Acceptance check: the stage strip shows five counts whose total equals the number of applications.
  - Source: `webui/src/features/career/types.ts` (`APP_STATUS`); `webui/src/features/career/lib/job-board.ts` (`pipeline`); `Applications.tsx`.
- **JOBBOARD-FR-09**: An application with a follow-up date that has arrived, and is still open, shows as due.
  - Status: Built.
  - Acceptance check: an Applied application with a follow-up date on or before today shows "(due)" and the line "{n} ready for a follow-up message."; Offer and Closed do not show.
  - Source: `webui/src/features/career/lib/board.ts` (`followUpsDue`); `Applications.tsx`.
- **JOBBOARD-FR-10**: An application at Applied, Interview or Offer counts as an activity; moving it back to Saved or deleting it removes the activity.
  - Status: Built.
  - Acceptance check: after saving an application as Applied, the activity log has the key `application:{id}`; after saving it as Saved, the key is gone.
  - Source: `webui/src/features/career/actions.ts` (`saveApplicationAction`, `deleteCareerItemAction`).
- **JOBBOARD-FR-11**: Notes after a real interview can start a mock interview.
  - Status: Built.
  - Acceptance check: an application with "Questions you remember" filled shows "Mock interview from these notes", which opens `/work/interview?application={id}`.
  - Source: `Applications.tsx`; `webui/src/app/(authenticated)/work/interview/page.tsx`.
- **JOBBOARD-FR-12**: A job or an application can be deleted only after a second tap that names it.
  - Status: Built.
  - Acceptance check: the first tap shows "Tap again to delete “{job}” and its skills"; the second removes the job and its skills.
  - Source: `Targets.tsx`; `Applications.tsx`; `features/path/map/components/TwoTapButton`.
- **JOBBOARD-FR-13**: When the board cannot be read, the page says so and changes nothing.
  - Status: Built.
  - Acceptance check: with an unreadable file, the page shows "Your board could not be loaded. Nothing was changed. Reload the page."
  - Source: `webui/src/app/(authenticated)/work/career/page.tsx`; `webui/src/features/career/lib/store.ts`.

## Non-functional

- **JOBBOARD-NFR-01 (accessibility)**: Buttons, status menus and folded summaries are at least 44 pixels high on phones and tablets.
  - Status: Built.
  - Acceptance check: inspect the add, save and status controls at a phone width; each is 44 pixels or taller.
  - Source: `webui/src/app/(authenticated)/work/layout.tsx`; `Targets.tsx`; `Applications.tsx`.
- **JOBBOARD-NFR-02 (language)**: All text is English.
  - Status: Built.
  - Acceptance check: no other language appears on the page.
  - Source: the on-screen strings in `flow.md`.
- **JOBBOARD-NFR-03 (retention)**: No automatic deletion of board data was found.
  - Status: Unknown.
  - Acceptance check: a written retention rule exists, or is confirmed by the owner.
  - Source: `webui/src/features/career/lib/store.ts` (no expiry code found).
- **JOBBOARD-NFR-04 (privacy)**: The board is visible to the owner only, and the advert text goes to the person's own configured model only when they press "Find the skills".
  - Status: Built.
  - Acceptance check: the page note "Only your account can see it." is shown; the advert is sent only on the button press.
  - Source: `page.tsx`; `features/career/actions.ts`.
