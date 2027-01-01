# Project Recommender: architecture

## Parts

- **Page (server component)**: `webui/src/app/(authenticated)/work/projects/page.tsx`. Redirects `?tool=ideas` to `?tool=generate`, loads the saved projects for the active subject, and draws the page header and the tabs.
- **Redirect page**: `webui/src/app/(authenticated)/work/projects/generate/page.tsx`. Sends the person to `/work/projects?tool=generate`.
- **Tabs page (client)**: `webui/src/features/learning/projects/components/pages/ProjectsHubPage.tsx`. Shows the progress summary and the three tabs. Uses the shared tab hub (`webui/src/features/learning/components/ToolTabsHub.tsx`), which reads the `tool` parameter and falls back to the first tab.
- **My Projects (client)**: `webui/src/features/learning/projects/components/SavedProjectsBrowser.tsx` (search, sort, status filter, card and list views, sheet, undo) and `SavedProjectCard.tsx` (view, edit, status, delete, comments).
- **Generate (client)**: `webui/src/features/learning/projects/components/ProjectGeneratorPanel.tsx` (form, ideas, replace dialog) and `components/results/ProjectRecommenderResult.tsx` (idea cards, save, copy, "Not for me").
- **Blueprint (client)**: `webui/src/features/learning/guides/components/pages/ProjectBlueprintPage.tsx` and `components/results/ProjectBlueprintResult.tsx`. Shared guides feature.
- **Server actions (saved list)**: `webui/src/features/learning/projects/actions/saved.ts` (list, save, update, delete, restore after undo, add comment, delete comment).
- **Server actions (generate)**: `webui/src/features/learning/projects/actions/generate.ts` (`projectGenerateAction`).
- **Server action (blueprint)**: `webui/src/features/learning/guides/actions/project-blueprint.ts` (`projectBlueprintAction`).
- **Model calls**: `webui/src/features/learning/projects/lib/generate.ts` (ideas, with the instructions and the fields to fill) and `webui/src/features/learning/guides/lib/generate.ts` (`generateProjectBlueprint`).
- **Saved list store**: `webui/src/features/learning/projects/lib/db.ts`. One file, one write queue, file lock, atomic write.
- **Pure rules**: `lib/progress.ts` (counts and the "next up" choice), `lib/session.ts` (generate session, rejection reasons, feedback text sent to the model), `lib/title.ts` (title matching), `lib/clamp.ts` (cuts model text to stored limits), `lib/options.ts` (size and difficulty lists). Subject checks use the shared master-subject helpers.
- **Types and limits**: `webui/src/features/learning/projects/types/index.ts`.
- **Hooks**: `webui/src/features/learning/projects/hooks/useSavedProjects.ts` (keeps the list, the busy state and the error in sync with each action).
- **Shared pieces**: `webui/src/features/common/components/page-header`, `states`, `webui/src/features/learning/explainer/` (form hooks, fields, result blocks), `webui/src/features/master-subject/` (active subject), `webui/src/lib/random-choice` (the random size choice).

## Server and browser split

- The page loads the saved list on the server for the active subject, so the My Projects tab opens with data.
- Every change to the saved list is a server action that returns the whole list for the subject; the browser replaces its copy with that list.
- The Generate ideas and the form are kept in the browser (local storage), because they are not saved until the person saves them. Model calls happen on the server only.
- Why it matters: a saved project can only be changed by its owner and only in the active subject; unsaved ideas stay on the person's device.

## Request flow

```
Browser → /work/projects (server page) → validateIdentity → getMasterSubjectScope → listSavedProjects (file)
        → tabs (client) with the saved list

Browser → Generate "Generate projects" → projectGenerateAction(form, titles on screen, rejection reasons)
        → validateIdentity → validate → resolve random size → generateProjectRecommendations
        → getLlmForCurrentUser → runStructured (forced tool call, temperature 0.7) → ideas and advice
        → drop repeated titles (counted) → ideas shown and kept in the browser

Browser → "Save project" / "Save all" → saveProjectsAction(ideas)
        → validateIdentity → active subject required → clamp to limits → skip titles already saved
        → insertSavedProjects (queued, locked write) → full list back to the browser

Browser → Blueprint "Generate Blueprint" → projectBlueprintAction(form)
        → validateIdentity → generateProjectBlueprint → model call → blueprint shown
        → "Save to My Projects" → saveProjectsAction([project])
```

## Connections to other apps

- [Job board](../job-board/README.md): skill links point here ("Practice projects") when no other tool matches.
- Master subjects: the saved list follows the subject chosen on the Learn page.
- Learning milestones (see the `milestones` app): not read here; a project is not a milestone.
- [CV Builder](../cv-builder/README.md) and [Get known](../get-known/README.md): not linked from this app. Work from a project can be recorded in Get known by hand.

## AI and external calls

- **Generate ideas**: sends the topic, the size (a random choice is resolved on the server before the call), the difficulty, the number of ideas (1 to 10), the custom instructions (up to 1,000 characters), a variation seed, the titles of the ideas on screen (up to 200), and the learner's "Not for me" reasons (last 20, titles cut to 120 characters). Returns the ideas and advice. Saved projects are not sent.
- The model is told to write exactly the number of ideas asked for, with the listed fields.
- Failure on the person's screen: the error line under the form shows the message from the server ("Could not generate projects. Please try again." when no message is available).
- **Blueprint**: sends the master topic, the subtopic focus, the target mastery, and the preferred industry when given. Returns one spec.
- The AI calls use the account's own settings and the per-user rate limit.
- **eu-compliance-review applies**: free-text fields (topic, instructions, and reasons) go to the model. The app states that saved projects are not sent. Personal details should not be typed into these fields.
