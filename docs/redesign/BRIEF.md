# Redesign brief (read by every redesign agent)

Started 2026-12-30. One agent owns one app. Review it, redesign it, build it, check it, and fix what you find, all in one run.

## Goal

Each app should be professional grade and easy to use, on desktop (1366 and up) and on phone (390 wide). Improve the screens and also how the app works.

## Read first

- `.opencode/skills/inventor/SKILL.md`: use it to question how the app works and find a better way. Think widely, then build the best idea that fits in this run.
- `.opencode/skills/design-lab/SKILL.md`: use it for the screen. State the goal of the page, say whether today's page achieves it, then design.
- `webui/AGENTS.md`: React rules, data and AI rules, and the Next.js warning (read the docs in `node_modules/next/dist/docs/` before using an API you are unsure of).
- `DESIGN_STANDARD.md`: reference only, not a hard line. You may depart from it when your design is better.

The owner has already approved editing the live page directly and choosing the design without asking. Do not stop to ask questions. Still required: no new dependency.

## What to do

1. Find your app's route under `webui/src/app/(authenticated)` and its feature folder. Read the code.
2. Screenshot it as it is (see QA).
3. Decide the changes. Prefer a few that matter over a repaint: fewer steps to the main action, a useful empty state with a real example, clear loading, error and success states, results that lead to a next action, history or progress the person can see.
4. Build them.
5. Screenshot again at both widths, light and dark, look at the images, fix what is weak, and repeat once at least. Check filled states too: you may create fake data in your QA account or in the QA data folder.
6. Put a comment `// Adopted design (design-lab, 2026-12-30). Differs on purpose: ...` at the top of the main component.

## Must hold

- WCAG 2.2 AA: labels, contrast, keyboard, visible focus, reduced motion. Touch targets 44px on phones. No sideways scrolling.
- Theme tokens only, no hard-coded colours in new code.
- Keep typed input and saved data. Stored data formats stay backward compatible. Records stay scoped to the user and the active skill.
- AI output is labelled, and the page says what is sent to the model. Nothing that shames, traps or misleads.
- Every existing feature still works. If you remove or merge one, say so plainly in your report.
- Pure logic you add or change gets a `*.test.ts` with `node:test`, run as `webui/AGENTS.md` says.

## File ownership (8 agents work in this tree at the same time)

- Edit only your app's own route folder, feature folder, their tests, and your app's spec in `test_setup/e2e/specs/`.
- Do not edit shared code: anything in `features/common`, `features/sessions`, `features/navigation`, `features/master-subject`, `features/ai`, `components/`, `globals.css`, layouts, `ExplainerPageShell`, `ToolTabsHub`, `ChatTranscript`, or any component used by another app (grep before you edit). If a shared change is needed, work around it inside your app and write the request in your report under "Shared requests".
- No git command that changes anything (no stash, checkout, restore, reset, commit, add). Changes you did not make belong to someone else; leave them.
- Do not run `next build`. Do not touch the dev server on port 8010, or `/home/coder/test2/data` (real user data). Do not restart the QA server.

## QA

- A QA dev server runs on `http://127.0.0.1:8120` with fake accounts and dummy model keys, so AI calls fail there. Use that to check the error state, and fake stored results to check the success state. Data folder: `/tmp/opencode/qa/data`.
- Your source edits are mirrored to it every few seconds. To force it: `/tmp/opencode/qa/sync.sh`.
- Screenshots: `cd /tmp/opencode/qa && node shot.mjs <yourAccount> <path> <name> [dark]`. It reports sideways overflow and console errors. Read the PNG files to look at them. Use only your own account. For clicks and typing, write your own script in `/tmp/opencode/qa/work/<yourAccount>/`, using `shot.mjs` as the example.
- Your app's existing spec: from `test_setup/`, `E2E_BASE_URL=http://127.0.0.1:8120 npx playwright test e2e/specs/<spec>.spec.ts --workers=1`. Update it to match the new screen.
- Type check: `cd webui && npx tsc --noEmit -p . | grep <your folders>`. Errors in other folders are other agents' work in progress.
- Known before this run: tests that import a `server-only` module fail with the plain jiti command (`server-only` not found). Note it and move on.

## Privacy

Web searches must not contain the owner's name, email, project or company names, or other personal details.

## Report

Write `docs/redesign/reports/<app-slug>.md` (no Markdown tables, under 60 lines): goal, what was wrong, what changed, what you verified, what you did not, "Shared requests", and any open decision for the owner.

Your final reply is at most 120 words: status (done, partial or blocked), the main changes, anything unverified, and whether you have shared requests.
