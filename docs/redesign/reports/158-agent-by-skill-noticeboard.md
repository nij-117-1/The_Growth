# 158 Agent builder: by-skill, noticeboard, prebuilt, profile, subject

Date: 2026-12-30. Status: done, with the unverified items listed below.

## Goal and verdict per page

- By skill (`/agent-builder/by-skill`): see and switch which agents are on in each skill. Before: Partly (30+ rows, no way to find one). Now: Yes.
- Noticeboard (`/agent-builder/dashboard`, titled "Agent noticeboard"): topics to follow up, and act on them. Before: Partly (empty board gave no example). Now: Yes.
- Prebuilt (`/agent-builder/prebuilt`): find, switch and configure 35+ agents. Before: Partly (seven feature chips on every card, no search). Now: Yes.
- Profile (`/agent-builder/profile`): tell agents about yourself once. Yes before and after. Unchanged.
- Subject (`/agent-builder/subject`, "Skill notes"): edit each skill's subject.md. Yes before and after. Unchanged.

The task named a "noticeboard" route, but none exists separately. I treated the dashboard route as the noticeboard.

## What was wrong

- Prebuilt: each card showed seven feature chips at all times, so the page was very tall to scan. The heading "Prebuilt agents" appeared twice on phones.
- By skill: 30+ agents in one list with no search or On/Off filter.
- Noticeboard: the empty state had no example to start from.

## What changed

- `prebuilt-agents.tsx`: the feature chips now sit in a native `<details>` per card, summarised as "Features, n of 7 on". The section heading duplicating the page title is gone. The empty-search message no longer says "with this filter" when the filter is All.
- `agents-by-skill.tsx`: fixed indentation in the list. The empty-search message has the same wording fix.
- Kept from the earlier, interrupted run (reviewed, not reverted): search and All/On/Off filter on both lists (`agent-list-toolbar.tsx`, `lib/agent-filter.ts` with its `agent-filter.test.ts`), the one-tap "Fill in an example" on the noticeboard, and the "Adopted design" comments on the three components.
- `agent-builder-prebuilt.spec.ts`: two new tests (search and empty result; features disclosure count).
- `agent-builder-by-skill.spec.ts`: one new test (On/Off filter and search). Fixed the "Next" button lookup to exact match, because the Next.js dev-tools button also matches it.
- Profile and subject: no change.

## Verified

- `npx tsc --noEmit -p .` in `webui/`: 0 errors, after the last edit.
- `agent-filter.test.ts`: 5 of 5 pass.
- Screenshots on QA (qa158) at 1366 and 390, light and dark, for by-skill (filled), prebuilt, noticeboard (empty), profile, subject: no sideways overflow, no console errors.
- Browser click-through: on prebuilt, Off gives 2 of 32, search "quiz" narrows, an empty search shows the message and "Show all agents" resets. On by-skill in Piano, Off shows only Quiz Master, which is off there.
- Playwright, with temporary copies that sign in as qa158: by-skill 6 of 6 pass. The other specs (prebuilt, profile, subject, dashboard) pass 26 of 26 in the same run, including the new prebuilt tests.

## Not verified

- The specs as committed: they sign in as e2e011, e2e013, e2e015, e2e016 and e2e025, which are not in the QA data (only qa001 to qa163 exist). I ran copies that use qa158 and deleted them afterwards.
- Filled noticeboard (topics and notes) was not screenshotted. Phone dark mode was not checked for any page.
- AI features (Edit with AI, Chat, Skills) were not run: QA has dummy model keys.
- Contrast was checked by eye only, not measured.

## Environment notes

- Playwright's own Chromium 1260 is not installed (only 1200). I used the installed headless shell 1200 through my own copy of `shot.mjs` in `/tmp/opencode/qa/work/qa158/`, and through a temporary Playwright config that I deleted.
- The sign-in step of the screenshot script sometimes lands on the login page while the dev server compiles. Rerunning it fixes this.
- QA account qa158 now has fake data: two skills (Spanish A2, Piano), one agent off in Piano, and a "Fake Gardening" skill created by the spec run.

## Shared requests

- None required for this task.
- For the owner: the e2e account names in the specs do not exist in the QA data. The Playwright browser revision 1260 is missing on this machine. Any spec that uses `getByRole("button", { name: "Next" })` without `exact: true` can hit the dev-tools button too.

## Open decisions for the owner

- Confirm that "noticeboard" means the dashboard route.
- The file names `subject.md` and `dashboard.md` show up as headings and tabs. Plain names such as "Skill notes" might suit users better. The shared memory editors would need to change too, so I did not do this.
