# Foresight Trainer

Route: `/think/foresight-trainer` (page file `webui/src/app/(authenticated)/think/foresight-trainer/page.tsx`; `(authenticated)` is a route group and does not appear in the URL).

Catalogue line: "Practise seeing consequences before they happen: decide, explain why, and learn what you missed." (`docs/APP_CATALOGUE.md`, section Think).

## Summary

The Foresight Trainer runs a short branching scenario. An AI model writes a tense situation for a role the learner picks (or a random one). At each scene the learner chooses an option (or writes their own), says why, and optionally forecasts what will happen. The learner can ask the coach to check the draft first (the story does not move). When the learner commits, the story moves on, the coach scores the choice on five dimensions, and the learner ticks which consequences they saw coming. After the last scene, a report is written.

Terms used in this folder:

- **Scenario**: one run of the trainer, with a role, a skill, a setting, a difficulty, stakes, and a number of scenes (3, 5, 7, 10, or random 3 to 6).
- **Scene**: one situation with a decision point, a time pressure line, and a list of options.
- **Draft**: the learner's choice and reasoning before commit. Checking a draft is free and repeatable.
- **Commit**: locks the choice and moves the story on. It cannot be undone.
- **Forecast**: the learner's guess at what happens next, written before the commit.
- **Seen coming**: after the commit, the share of the listed consequences the learner ticks as foreseen.
- **Blueprint**: the hidden plan of the scenario that the model keeps for later scenes (shown to the model, not to the learner).

## Where it is reached

- Navigation board: the Think hub lists it as "Foresight" with the blurb "Think ahead about what a choice leads to." in the group the page calls "More" (`webui/src/app/(authenticated)/think/page.tsx`).
- Category navigation: `webui/src/features/navigation/lib/app-categories.ts` lists `/think/foresight-trainer` under Think.
- Practice tool list: `webui/src/features/practice/lib/foresight-trainer-tools.ts` links to this route.
- Older address: `webui/src/features/navigation/lib/app-categories.ts` lists `/practice/foresight-trainer` as an alias of this route. Whether it redirects was read from code only.
- Only URL: `/think/foresight-trainer`.

## Sub-apps, tabs, and modes

There are no tabs or modes. The page has four stages, all in one route:

- **Set-up** (`SetupForm.tsx`): the form to start a scenario. Shows when no scenario is open.
- **Scene board** (`results/ForesightBoard.tsx`): the current scene, the options, the draft, the review, and the commit. Shows while a scenario is open.
- **Reality check** (`results/RealityCheck.tsx`): after a commit, shows the consequences and the ticks.
- **Report** (`results/ForesightReport.tsx`): written after the last scene is committed.

The progress panel (`ForesightProgress.tsx`) sits beside the set-up form and lists finished scenarios on this device. It is not a separate app.

## Access

- The route is in the `(authenticated)` group and uses the shared session component. The server actions in `webui/src/features/practice/foresight-trainer/actions/index.ts` do not call `validateIdentity()` themselves; they call the model through `getLlmForCurrentUser()` (the signed-in user's AI settings). This was read from code only; see Open questions.

## Exits and outcomes

- **New scenario** (header button, shown when a scenario is open): if the open scenario is unfinished and has work in it, the browser asks `Leave the "{theme}" scenario? Its story and your draft are discarded.` before it returns to set-up. A finished scenario is added to the progress list (see `data.md`).
- **Commit decision** on the last scene: ends the scenario and writes the report.
- **Write my report** (shown after a failed report): retries the report only.
- **Practise this** (progress list entries, and after a report as "Practise this next"): ends the open scenario, sets the custom instructions to "Train this weak spot: {focus}", and starts a new scenario with the other saved settings.
- **Clear finished scenarios**: asks `Clear all {n} finished scenarios and their scores on this device? This cannot be undone.` and then empties the progress list.
- **Outcome**: a score for each decision (five dimensions, 0 to 10, and an overall score), coach feedback, the consequences, the next scene or the end, and a final report with archetype and skill level.

## Open questions

- The scenario stage is restored from browser or session storage (`usePersistedState`); the exact restore rules after a reload were read only from the hook's comments and code.
- Layout at phone widths, and the rating buttons ("Helpful", "Not helpful"), were not run in a browser.
- The scenario text is AI-written fiction. The page says so in the set-up note; whether the model's text is checked for harm was not found in this app.

## Index

- [architecture.md](architecture.md): parts, server and browser split, request paths, external calls.
- [flow.md](flow.md): pages, steps, and the on-screen text.
- [design.md](design.md): layout, patterns, colour roles, interaction rules.
- [data.md](data.md): stored records, fields, lifecycle.
- [requirements.md](requirements.md): numbered requirements with status and acceptance checks.

Architecture note: `../../webui/architecture.md`.
