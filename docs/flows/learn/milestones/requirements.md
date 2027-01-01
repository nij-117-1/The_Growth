# Milestones & Portfolio: requirements

Status key: Built, Partial, Not built, Unknown. Source paths are under `webui/src/`.

## Functional requirements

- **MILESTONES-FR-01 (Built):** The learner can add a milestone with a title, a skill, a "can do" statement, and a verification method.
  - Acceptance: "Add milestone" opens the dialog; "Save milestone" adds the item to the ladder.
  - Source: `components/MilestoneFormDialog.tsx`, `components/DraftFields.tsx`, `actions.ts` (`addMilestonesAction`).
- **MILESTONES-FR-02 (Built):** The ladder is ordered, and the first unachieved milestone is marked "Next up".
  - Acceptance: the next open milestone shows the "Next up" label.
  - Source: `components/MilestoneCard.tsx`, `lib/milestones.ts`.
- **MILESTONES-FR-03 (Built):** Milestones can be edited, moved, and deleted; delete asks for confirmation.
  - Acceptance: "Delete milestone" is confirmed before removal.
  - Source: `actions.ts` (`updateMilestoneAction`, `moveMilestoneAction`, `deleteMilestoneAction`), `components/MilestoneCard.tsx`.
- **MILESTONES-FR-04 (Built):** A milestone can be marked "Working on it" or "Achieved"; achieved milestones record the date.
  - Acceptance: "Mark achieved" sets the status to "Achieved" and records the time.
  - Source: `actions.ts` (`setMilestoneStatusAction`), `types.ts`.
- **MILESTONES-FR-05 (Built):** Evidence can be added as a note, a link, or a reflection, and removed after a confirm.
  - Acceptance: "Evidence added." follows an add; "Remove this evidence?" is asked before removal.
  - Source: `components/EvidenceSection.tsx`, `actions.ts` (`addEvidenceAction`, `removeEvidenceAction`).
- **MILESTONES-FR-06 (Unknown):** Links are meant to be http or https addresses.
  - Acceptance: a link with another scheme is refused. The type comment says "http or https address"; the check was not found in the files read.
  - Source: `types.ts` (`Evidence.url`).
- **MILESTONES-FR-07 (Built):** Images are not accepted as evidence; the learner is asked to add a link instead.
  - Acceptance: the text "Images are not supported yet. Add a link to the photo or video instead." is shown.
  - Source: `components/EvidenceSection.tsx`.
- **MILESTONES-FR-08 (Built):** The AI can suggest an ordered ladder of 4 to 8 milestones; nothing is saved until the learner accepts.
  - Acceptance: "Suggest with AI" shows suggestions; "Tick at least one milestone to save." appears when none are ticked.
  - Source: `actions.ts` (`suggestMilestonesAction`), `lib/suggest.ts`, `components/SuggestPanel.tsx`.
- **MILESTONES-FR-09 (Built):** AI suggestions use only the self-check, test, or portfolio verification methods.
  - Acceptance: no suggestion has the "coach" method.
  - Source: `types.ts` (`AI_VERIFICATION_METHODS`).
- **MILESTONES-FR-10 (Built):** The portfolio lists achieved milestones in date order, with their evidence, and can be printed or saved as PDF.
  - Acceptance: an achieved milestone appears on the Portfolio tab; "Save as PDF" opens the print dialog.
  - Source: `components/PortfolioView.tsx`.
- **MILESTONES-FR-11 (Built):** A milestone can link to a skill tree and one of its skills.
  - Acceptance: the "Link to a skill tree" option offers "Not linked" and "Whole tree"; a missing skill shows "The linked skill tree or skill no longer exists."
  - Source: `components/MilestoneFormDialog.tsx`, `types.ts`.
- **MILESTONES-FR-12 (Built):** Physical subjects get a safety note in the suggestions.
  - Acceptance: with a physical subject, the note "This subject is physical. The ladder will start with safe basics." appears.
  - Source: `components/SuggestPanel.tsx`, `types.ts` (`SubjectInfo.kind`).

## Non-functional requirements

- **MILESTONES-NFR-01 (Built):** The user must be signed in for every action.
  - Acceptance: every action reads the identity on the server.
  - Source: `app/(authenticated)/learn/milestones/page.tsx`, `actions.ts`.
- **MILESTONES-NFR-02 (Built):** AI output is labelled "AI-generated · check before you accept".
  - Acceptance: the label appears on the suggestion panel.
  - Source: `components/SuggestPanel.tsx`.
- **MILESTONES-NFR-03 (Built):** The app does not claim to verify physical safety.
  - Acceptance: the physical note says the app cannot confirm the form is safe.
  - Source: `components/SuggestPanel.tsx`.
- **MILESTONES-NFR-04 (Unknown):** Retention of milestones, evidence, and AI replies.
  - Acceptance: a written retention rule exists. Not found in the code read.
- **MILESTONES-NFR-05 (Unknown):** Phone layout, print output, and keyboard use in a real browser.
  - Acceptance: manual tests. Not run.
