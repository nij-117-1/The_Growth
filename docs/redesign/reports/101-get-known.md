# 101 Get known (/path/known)

Goal: keep a list of real public work, pick a next step, and make a one-page profile to copy or download. Nothing is published.

## Is today's page achieving it?
Partly. Before the change:
- The output (the one-page profile) sat behind a third tab, so the person could not see what they were building while adding work.
- The first-run state (no path yet) was a dead end: two buttons and no picture of the result.
- The next step was a sidebar card with no action; "I did this" needed a trip to the Ideas tab.

## What changed
- One screen instead of three tabs. "My work" and "Your next step" sit on the left. "Your one page" (live preview, Copy, Download) sits on the right, sticky on desktop, stacked after the work on phones.
- "I did this" on the next step opens the form already filled with that idea.
- The ideas ladder is a collapsed list under the next step, with its count.
- The profile editor (name, About me, choose work, optional AI draft) is folded under the preview in a native `<details>`. Its messages show inside it; preview messages show above the preview.
- First-run state: a labelled example profile ("This is what you will end up with", made-up data) under the "set your path" card. New file `components/SamplePage.tsx`.
- Adopted-design comment added at the top of `KnownApp.tsx`.

Removed or merged, said plainly: the "My work", "Ideas" and "My profile" tabs are gone. Ideas moved under the next step; the profile moved under the preview. The save message now reads "Saved “…”. It is now on your one page." Stored data, actions and the AI prompt are unchanged.

## Verified
- Screenshots at 1366 and 390, light and dark, empty and filled (QA account qa101, fake path and two fake entries): no sideways scrolling, no console errors.
- Editor opened on phone: save message, choose-work checkboxes, AI error text shown in plain words (no model in QA).
- `tsc --noEmit` on webui: no errors (whole project at the time of the last run).
- `known.test.ts` passes with `node -e "require('jiti')(process.cwd())(...)"`.
- `test_setup/e2e/specs/path-known.spec.ts` rewritten for the one-screen layout: 8 of 8 passed on the final run. Earlier runs failed on two timing races (clicks before hydration, one aborted navigation during a dev recompile) and one sign-in timeout. The spec now waits for network idle after each load.

## Not verified
- Keyboard walk-through and screen reader.
- Contrast measured. Primary green with white text is the open owner decision from 001.
- Long data (200 entries) and very long names.
- `actions.test.ts` does not run under plain jiti: `Cannot find module '@/features/user-data/lib/user-data-store'` (the `@/` alias). Pre-existing; I did not change `actions.ts` or its test.
- One early spec run used a stale copy at `/home/coder/test2/test_setup`, outside the repo. Nothing there was edited; the final runs used the repo's `test_setup`.

## Shared requests
None.

## Open decision for the owner
Same as 001: white text on the primary green (Add your work, I did this, Copy profile) is below 4.5:1 if measured. Changing `--primary` in `globals.css` would fix it everywhere.
