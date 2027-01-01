# Agent brief (every subagent reads this first)

You own one card in `STEPS.md`. Build it, check it, report it.

## Read, in this order

1. `docs/leveling/README.md`, `GAME_RULES.md`, and your card in `STEPS.md`. Then your groups in `MERGE_DECISIONS.md`: only a `yes` may be merged. Details are in `MERGE_MAP.md`.
2. `changes/README.md`, then the guide in `changes/` for each page you touch. For anything visible, also `changes/DESIGN.md`. Rules and steps win over guides.
3. `webui/AGENTS.md`. It wins over this file on code style and data rules.
4. `webui/src/features/activity-log/README.md`, before you record anything.
5. The Next.js docs in `webui/node_modules/next/dist/docs/` before using an API you are unsure of. This version differs from what you remember.

Load a skill only when needed: `nextjs-development` for pages and actions, `screen-fix` for a merged page, `design-lab` for S08, S09 and S13.

## Before you write code

- Run `git status`. Changes you did not make belong to someone else. Leave them.
- Check that the plan is still true: open the files your card names. If the code differs, follow the code and say so in your report.
- Check that the steps you depend on are ticked in `PROGRESS.md`. If not, stop and report "blocked".

## Must hold

- **Scope.** Edit only what your card owns, plus your app's routes and its spec in `test_setup/e2e/specs/`.
- **Shared files.** In phase 4, do not edit `next.config.ts`, `features/navigation`, `config/`, tool registries, layouts, `globals.css`, `features/system`, `features/activity-log` or `features/common`. Write the exact change you need under "Shared requests".
- **Data.** Never change the format or place of saved data without a reader for the old one. Never open real user data or `.env` files. Use made-up data.
- **Trust.** The user comes from `validateIdentity()`. The server decides that work is finished. Labels are fixed text, never what the person wrote.
- **XP.** No app and no AI reply contains an XP number. Apps record difficulty and result. `lib/xp.ts` does the rest.
- **Log keys.** One key per real completion, so a retry or reload counts once.
- **A failed log write never fails the person's own save.**
- **Merges.** An empty or `no` decision means: do not merge. Connect the apps only. No feature is lost. If you must drop one, stop and ask through your report.
- **Adopted designs.** Many screens carry an `Adopted design` comment. Keep the design when you add the Finish panel or tabs.
- **No new dependency. No git command that changes anything.**
- **Privacy.** Web searches must not contain names, email, project or company names.

## Check your work

You have few tools. Do not start the app, a dev server, a build or Playwright.

- Write unit tests for pure logic, next to the code.
- Read your changed files again from top to bottom. Check imports, types, and the empty, error and loading states.
- Search for every use of a function or type you changed.
- If you have a shell, run `npx tsc --noEmit -p .` and your unit tests from `webui/`. If not, write "tests written, not run".
- Never claim how a screen looks. Write "screen not checked".

## Report

Write `docs/leveling/reports/<card>.md`, under 60 lines, no tables:

- Status: done, partial or blocked
- What changed, with file paths
- Apps connected, with the log key of each
- Verified, with the command and its result
- Not verified
- Shared requests: file, exact change, reason
- Decisions for the owner

Do not edit `PROGRESS.md`. The main agent does that after checking your report. Your final reply is at most 120 words.

## For the main agent

- Phases 1, 2, 3 and 5: one subagent at a time. Phase 4: up to 8 at once, one per card. W03 before W07 if both need `people/actions.ts`.
- After each report: read the diff, run the type check and the tests yourself, then tick `PROGRESS.md`. A claim without evidence is not a tick.
- Apply shared requests yourself in one pass, or in S12.
- Stop after F3, S05 and S09 so the owner can try the app.
- Ask the owner before committing. One commit per step, so each step can be reversed alone.
- No step runs on real data before the owner has made a backup (S00).

Launch prompt (agent type `general`):

```
Work in /home/weare/test2/The_Growth. You own card <CARD> in docs/leveling/STEPS.md.
Read docs/leveling/AGENT_BRIEF.md first and follow it exactly.
Do not start the app. Time is tracking only and gives no XP.
Approved merges in this card: <groups marked yes, or none>.
Notes from earlier steps: <links to reports this card depends on>.
Build the card, check it, write docs/leveling/reports/<card>.md, then reply in at most 120 words.
```
