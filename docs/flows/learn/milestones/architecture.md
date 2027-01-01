# Milestones & Portfolio: architecture

## The parts

- **Route page** (`webui/src/app/(authenticated)/learn/milestones/page.tsx`, server component): reads the identity, loads the milestones and the path offer in parallel, and renders the client page.
- **Page component** (`webui/src/features/learning/milestones/components/MilestonesPage.tsx`, client): the header, the progress bar ("Milestones achieved"), the two tabs, and the add and edit dialog.
- **Milestone card** (`components/MilestoneCard.tsx`): one milestone with its status, its actions, and its evidence.
- **Form dialog** (`components/MilestoneFormDialog.tsx`, with `DraftFields.tsx`): adds or edits a milestone.
- **Evidence section** (`components/EvidenceSection.tsx`): lists and adds evidence.
- **Suggest panel** (`components/SuggestPanel.tsx`): the topic or skill field, the optional skill tree, and the suggestions to review.
- **Portfolio view** (`components/PortfolioView.tsx`): the achieved milestones in date order, with a print stylesheet; it renders the same Markdown that can be copied or downloaded.
- **Path steps and example ladder** (`components/PathSteps.tsx`, `components/ExampleLadder.tsx`): the steps of the ladder and an example ladder for the empty state.
- **Shared bits** (`components/bits.tsx`): small shared pieces.
- **Server actions** (`webui/src/features/learning/milestones/actions.ts`): `loadMilestonesAction`, `suggestMilestonesAction`, `addMilestonesAction`, `updateMilestoneAction`, `setMilestoneStatusAction`, `moveMilestoneAction`, `deleteMilestoneAction`, `addEvidenceAction`, `removeEvidenceAction`. Each returns `{ ok, data }` or `{ ok: false, error }`.
- **Store** (`lib/store.ts`): reads and writes the milestone list in the learner's data folder, in one namespace.
- **Pure logic** (`lib/`): the summary (`summary.ts`), ladder and path drafts (`path-draft.ts`), the tree link (`tree-link.ts`), suggestions (`suggest.ts`, `suggestions.ts`), and the milestone rules (`milestones.ts`).
- **Shared types** (`types.ts`): the milestone, the evidence, the drafts, the suggestion batch, and the subject information.

## Server and browser split

- The browser shows the ladder and the portfolio, and sends each change as an action.
- The server reads and writes the list, calls the AI model for suggestions, and checks each change.
- Why it matters: the list and its evidence are the learner's data and stay on the server; the AI key stays on the server.

## Request paths

```
Page load (server)
  → validateIdentity → loadMilestonesAction + loadPathOffer (in parallel)
  → MilestonesPage (browser) shows the ladder and the portfolio

Add or edit a milestone (browser)
  → addMilestonesAction / updateMilestoneAction (server action)
  → check the draft → write the list → return the updated list

Suggest with AI (browser)
  → suggestMilestonesAction (server action)
  → suggest.ts → signed-in user's light AI model
  → return a batch (reasoning, safety note, 4 to 8 suggestions) for review, not saved
  → accept selected → addMilestonesAction

Mark achieved (browser) → setMilestoneStatusAction (may add a reflection as evidence in the same write)
```

## Connections to other apps

- **Skill Architect** (not in the catalogue): a milestone can link to a skill tree and one of its skills (`treeId`, `nodeId`). The trees are listed for the form and the suggestion panel. See [platform pages](../../shared/platform-pages-a/README.md).
- **Master subject** (`features/master-subject`): the ladder belongs to the current subject; the subject's kind (knowledge, physical, creative, or mixed) changes the suggestions.

## AI and external calls

- **Suggest milestones (signed-in user's light AI model)**: sent: the topic or skill, the subject kind, the linked skill tree (if any), and a random seed. Returned: the model's reasoning about the steps, a safety note (empty for knowledge subjects), and 4 to 8 suggestions. Each suggestion has a title, skill, criterion, verification method (self-check, test, or portfolio only), a reason, and a difficulty from 1 to 5.
- The suggestion panel says "AI-generated · check before you accept" and "Nothing is saved until you accept."
- For physical subjects the page shows "This subject is physical. The ladder will start with safe basics. You can check each step yourself, for example by filming." The code says the app cannot confirm that form is safe.
- **Failure**: the error message is returned to the panel; the typed topic is kept.
- **eu-compliance-review applies**: the topic, the evidence, and the reflections are personal content; the topic and the linked tree are sent to the AI model.
