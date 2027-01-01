# Challenges (`challenges`)

## Summary

The Challenge Giver (the app's on-screen name is "Challenge Giver") writes practice challenges for a topic the person names. Each challenge has a title, a task, success criteria, hints and an estimated time, sized to the chosen type, level and time. The person writes an answer, and the app checks it against the success criteria. A passed check marks the challenge done. Challenges the person ticks, or answers, are kept when new ones are made. A "Kept" tab lists them with a done mark and the time spent, and can copy or download them as Markdown.

Short terms:

- **Challenge type**: Solve a problem, Build something, Find and fix a bug, or Explain it back.
- **Skill level**: Beginner, Intermediate or Advanced.
- **Time available**: 15 minutes, 30 minutes, 1 hour, or 2 hours.
- **Kept**: a challenge the person ticked or answered. It stays when "New challenges" is pressed.
- **Skill** (the active master subject): the saved draft and kept challenges belong to the active skill chosen on the Learn page. Without an active skill, nothing is saved.

## Where it is reached

- **Navigation board**: the Test yourself category, group "Practise", item "Challenges" (`webui/src/features/navigation/lib/app-categories.ts`).
- **Every URL**:
  - `/test-yourself/challenges` (the only page route).
- **Redirects from old addresses** (permanent, in `webui/next.config.ts`):
  - `/learning/challenges` and `/learning/challenges/...` go to `/test-yourself/challenges`.
- **Page title**: "Challenge Giver" (set by `SetPageTitle` in `webui/src/app/(authenticated)/test-yourself/challenges/page.tsx`). The route has no separate metadata block.
- **Route groups**: `(authenticated)` and `test-yourself` are folders; the real URL is `/test-yourself/challenges`.

## Sub-apps, tabs, and modes

- **Sub-apps**: None.
- **Tabs on the result page**:
  - **All challenges**: the generated challenges, the coach note, "New challenges", and each challenge's answer and check.
  - **Kept (N)**: the ticked or answered challenges, with done marks, time spent and export. N is the count of kept challenges.
- **Modes**: None.
- **Shared data and design**: uses the explainer shell for the form and result, but not the session wrapper. Its saved data is per skill, not per session. Its AI calls are its own.

## Access

- The section layout (`webui/src/app/(authenticated)/test-yourself/layout.tsx`) calls `validateIdentity()`. A person who is not signed in is stopped there.
- The saved draft needs an active skill. Without one, the form shows: "No skill is active, so this draft and your kept challenges will not be saved. Choose a skill on Learn to save them per skill." A link goes to the Learn page.
- The model must be configured for the person. Otherwise: "Add a model profile in Settings > AI, or ask an admin to configure a shared key."

## Exits and outcomes

- **Give challenges**: makes a first batch from the form. Requires a topic.
- **Tune the challenges** (a folded panel): changes type, level, time, count and instructions. Its summary shows the current choice.
- **New challenges** (on the result): makes a new batch. Kept challenges stay; the rest are replaced.
- **New batch at [level]** (after a pass, on a challenge): makes a batch one level up, and sets the form to that level.
- **Reset** (two taps when there is content, within 4 seconds): deletes the saved result and any ticked challenges, and clears the form.
- **Copy** (per challenge, coach note, kept list) and **Download .md** (kept list): copy or save as Markdown.

## Open questions

- Reset removes ticked challenges too. The confirm says only "Tap again to reset"; the confirm does not name what will be removed.
- Nothing was run in a browser. Screen text and behaviour were read from the source files.
- The check does not run code. The app says so on screen: "AI check of what you wrote. It does not run code, and it can be wrong."

## Index

- [architecture.md](architecture.md): parts of the app, request path, AI calls.
- [flow.md](flow.md): the pages and tabs in order, with the on-screen text.
- [design.md](design.md): layout, patterns, colour roles, interaction rules.
- [data.md](data.md): the saved records and their fields.
- [requirements.md](requirements.md): numbered requirements with status and checks.
- Related apps: [Theoretical Questions](../theoretical-questions/README.md), [Performance Grader](../performance-grader/README.md), [Scoreboard](../scoreboard/README.md).
