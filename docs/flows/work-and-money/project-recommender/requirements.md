# Project Recommender: requirements

Status meanings: Built (in the code), Partial (in the code with a known gap), Not built, Unknown (not confirmed in the code).

## Functional

- **PROJECTS-FR-01**: The person can generate project ideas for a topic, with a size, a difficulty and a number from 1 to 10.
  - Status: Built.
  - Acceptance check: with an empty topic, the form shows "Topic is required"; with a topic, "Generate projects" shows the ideas and the advice.
  - Source: `webui/src/features/learning/projects/types/index.ts` (`ProjectRecommenderFormSchema`); `components/ProjectGeneratorPanel.tsx`; `actions/generate.ts`.
- **PROJECTS-FR-02**: Ideas stay unsaved until the person saves them, and a new list asks first when unsaved ideas would be replaced.
  - Status: Built.
  - Acceptance check: generate ideas, press "Start a new list" with unsaved ideas; the dialog "Replace unsaved ideas?" appears; "Keep them" leaves them.
  - Source: `ProjectGeneratorPanel.tsx` (`submitFresh`, `pendingFresh`).
- **PROJECTS-FR-03**: "Generate more" and "Regenerate" avoid the titles on screen, and repeated titles the model returns anyway are removed and counted.
  - Status: Built.
  - Acceptance check: a repeated title is removed from the ideas; the count is passed on with the result.
  - Source: `lib/generate.ts` (`excludedKeys`, `repeats_removed`); `ProjectGeneratorPanel.tsx` (`excludeTitles`).
- **PROJECTS-FR-04**: A "Not for me" reason removes the idea from the screen and is sent with the next request.
  - Status: Built.
  - Acceptance check: reject an idea with "Too hard"; the idea disappears; the next request includes the line "was rejected: Too hard".
  - Source: `ProjectGeneratorPanel.tsx` (`rejectIdea`); `lib/session.ts` (`feedbackNotes`, `REJECT_REASONS`).
- **PROJECTS-FR-05**: Saving an idea adds it to My Projects; a title already saved for the same subject is skipped and the person is told.
  - Status: Built.
  - Acceptance check: save an idea already in the list; the notice "Those ideas are already in your saved list." shows.
  - Source: `actions/saved.ts` (`saveProjectsAction`); `ProjectGeneratorPanel.tsx` (`saveProjects`).
- **PROJECTS-FR-06**: Saving needs an active master subject.
  - Status: Built.
  - Acceptance check: with no active subject, a save returns "Choose a master subject first from the Learn page."
  - Source: `actions/saved.ts` (`requireActiveSubject`).
- **PROJECTS-FR-07**: My Projects shows progress (done, in progress, not started) and the next project to pick up.
  - Status: Built.
  - Acceptance check: with two projects, one Done, the summary reads "1 of 2 done" and "Next up: {title}" for the other.
  - Source: `lib/progress.ts` (`projectProgress`, `nextUpProject`); `ProjectsHubPage.tsx` (`ProgressSummary`).
- **PROJECTS-FR-08**: Projects can be searched, sorted and filtered by status.
  - Status: Built.
  - Acceptance check: search for a word in a comment; the card is listed; "Sort by" "Title A to Z" orders by title.
  - Source: `components/SavedProjectsBrowser.tsx` (`matchesQuery`, `sortProjects`).
- **PROJECTS-FR-09**: Status, title, description, hours and the lists can be edited; the edit form checks the hours.
  - Status: Built.
  - Acceptance check: enter "0" for estimated hours; "Estimated hours must be a whole number of 1 or more." shows and nothing is saved.
  - Source: `components/SavedProjectCard.tsx` (`patchFrom`); `types/index.ts` (`SavedProjectPatchSchema`).
- **PROJECTS-FR-10**: Setting a project to Done records the date; moving it away clears the date.
  - Status: Built.
  - Acceptance check: set Done; "Done {date}" shows; set In progress; the date is gone.
  - Source: `actions/saved.ts` (`updateSavedProjectAction`).
- **PROJECTS-FR-11**: A deleted project can be undone for a short time.
  - Status: Built.
  - Acceptance check: delete a project (second tap); 'Deleted "{title}".' and "Undo" show for about eight seconds; "Undo" restores it.
  - Source: `SavedProjectsBrowser.tsx` (`UNDO_WINDOW_MS`, `UNDO_LIMIT`); `actions/saved.ts` (`restoreSavedProjectAction`).
- **PROJECTS-FR-12**: Comments can be added to a project and removed.
  - Status: Built.
  - Acceptance check: add a comment; it appears under "Comments on {title}" and in the sheet's "Last comment".
  - Source: `actions/saved.ts` (`addSavedProjectCommentAction`, `deleteSavedProjectCommentAction`); `SavedProjectCard.tsx`.
- **PROJECTS-FR-13**: Blueprint produces one spec from a topic, a focus and a target, and its result can be saved.
  - Status: Built.
  - Acceptance check: with all three required fields, "Generate Blueprint" shows a result; "Save to My Projects" becomes "Saved to My Projects".
  - Source: `webui/src/features/learning/guides/types/index.ts` (`ProjectBlueprintFormSchema`); `guides/actions/project-blueprint.ts`; `ProjectsHubPage.tsx`.
- **PROJECTS-FR-14**: Old addresses for projects and guides lead to the current tabs.
  - Status: Built.
  - Acceptance check: open `/learning/projects` and `/learning/guides/suggest-projects`; the page lands on `/work/projects` or `/work/projects?tool=generate`.
  - Source: `webui/next.config.ts` (lines 117, 191, 192); `webui/src/app/(authenticated)/work/projects/page.tsx`.
- **PROJECTS-FR-15**: The app says what is sent to the model.
  - Status: Built.
  - Acceptance check: the note "Sent to the AI model: your topic and options, your custom instructions, the titles of the ideas on screen, and your "Not for me" reasons. Saved projects are not sent." shows above "Generate projects".
  - Source: `ProjectGeneratorPanel.tsx`.

## Non-functional

- **PROJECTS-NFR-01 (accessibility)**: Controls are labelled; the error line is an alert and scrolls into view; arrow keys move between cards when focus is outside a field.
  - Status: Built.
  - Acceptance check: tab to the search box, the status select and the view switch; each has a label.
  - Source: `SavedProjectsBrowser.tsx`; `ErrorNote.tsx`.
- **PROJECTS-NFR-02 (privacy)**: Saved projects are visible to the owner only. Unsaved ideas stay in the browser. Saved projects are not sent to the model.
  - Status: Built.
  - Acceptance check: no saved-project text appears in the model request; the note says so.
  - Source: `lib/generate.ts`; `ProjectGeneratorPanel.tsx`.
- **PROJECTS-NFR-03 (limits)**: Stored text has limits (title 200, description 2,000, lists 50 items, comments 2,000).
  - Status: Built.
  - Acceptance check: a model reply with a longer title is cut to 200 characters before saving.
  - Source: `types/index.ts`; `lib/clamp.ts`.
- **PROJECTS-NFR-04 (retention and size)**: No limit on the number of saved projects was found.
  - Status: Unknown.
  - Acceptance check: a cap exists, or the owner confirms that none is wanted.
  - Source: `lib/db.ts`.
- **PROJECTS-NFR-05 (language)**: All text is English.
  - Status: Built.
  - Acceptance check: the on-screen text is English.
  - Source: `components/`.
