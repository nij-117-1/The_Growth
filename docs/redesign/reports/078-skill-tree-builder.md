# 078 Skill tree builder (/learn/skill-architect)

Goal: a learner turns a topic into a level-by-level skill tree in one step, then sees the next skill and ticks it off. Who: someone learning a new skill who wants to know what to do next.

Is it achieving it: Partly. The "Next up" card already named the next skill, but acting on it meant finding the checkbox inside a level list. On phones the progress note (the main "what next" action) sat below every level, about 1000px down. The create page's sent-data note was in a side panel, and the loading text ("Deconstructing skills…") did not say what was happening.

## What changed
- Detail page, "Next up": a one-tap "Mark “<skill>” done" button, so the main action takes one tap.
- Detail page, order: progress summary, Next up, the progress note with its results, then the root skills by level. Before, the note and results came last. The note also says the current tree is sent with it.
- Progress update success shows a toast ("Next steps updated.").
- Create page: the sent-data note now sits under the Generate button ("Sent to an AI model: your topic and the answers above…"). The side-panel privacy paragraph is removed.
- Create page loading: the button reads "Building your skill tree…" and a status line says it can take a minute and that answers stay in the form. Saving has its own status line.
- New pure helper `nextRootSkill` in `lib/progress.ts`, with 4 tests in `progress.test.ts`.
- Adopted-design comments on the create and detail components (they differ on purpose from the shared form and progress layout).
- Spec `learn-skill-architect-new.spec.ts`: the privacy assertion now matches the new note.

Unchanged: all props, saved data format, owner and master-subject scoping, rename, remove, add, regenerate, copy checklist, delete, and the progress API.

## Verified
- `progress.test.ts`: 20 of 20 pass (`node -e "require('jiti')(process.cwd())(...)"`).
- `tsc --noEmit -p .` from `webui/`: 0 errors across the whole project.
- Screenshots at 1366 and 390, light and dark, before and after, with a fake saved tree (3 levels, 11 root skills) in qa078. No sideways overflow, no console errors.
- Browser run as qa078: Mark done saves to the tree file and moves Next up. Progress note with no model shows the error and keeps the typed note. Create page with no model shows the error and keeps the topic.
- Playwright, `learn-skill-architect-new` and `learn-skill-architect-id` specs: 9 of 9 pass against 127.0.0.1:8120.

## Not verified
- A real AI reply: the QA server has dummy keys, so "Get next steps" success and a freshly generated tree were not seen on screen.
- Keyboard walk-through and screen reader. Focus rings come from the shared Button, not checked by hand.
- Reduced-motion behaviour (no new motion was added).
- Phone pending state: the status line under the sticky Generate button is below the fold while it runs. The button label carries the same message.

## Not in this app
- The Skill Trees library (the grid, empty state and "New skill tree" button) is rendered by `/learn/knowledge-map?tool=skills`, owned by 066 Maps & Skills. I did not edit it. `SkillTreeListPage.tsx` lives in my folder, so 066 should check any change there.

## Shared requests
- None. Only my folders and my spec were edited.

## Open decisions for the owner
- The progress note is always open on the detail page. If you prefer it collapsed on phones, that is a one-line change, but it hides the main "what next" action.
- The tree-generation prompt was not changed. A "start from a level I already know" option would need a model and prompt change, so it was left out.
