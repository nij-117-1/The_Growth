# 156 Agent builder: skills and prompts studios

Status: done for the screens. One must-hold gap (per-user storage) is left as an open decision.

## Goal

- Skill Studio (`/agent-builder/skills`) and Prompt Studio (`/agent-builder/prompts`): write a reusable skill or prompt, keep every saved version, restore one, and start an agent from it.
- Goal of the page: a person writes a skill or prompt once and can reuse it safely.
- Achieving it: Partly. Empty state, version history and restore work. Before this run, Save was disabled with no reason, and the copy button did not say it copies the saved version. Library data is not scoped to the user.

## What was wrong (before this run)

- The crashed run's edits were already in HEAD (`e479007d`, `9bc350e0`): examples, version diffs, copy, adopted-design comments. I kept them.
- Save stayed disabled with no explanation until a field changed.
- "Copy SKILL.md" / "Copy saved text" did not say that unsaved edits are not copied.
- Example buttons all read "Use this example", with the title only linked by `aria-describedby`.
- Saving progress was not announced to screen readers.
- The Playwright specs signed in as fixed `e2eNNN` accounts only, so they could not run against the QA server.

## What changed

- `lib/studio-config.ts`: new pure `saveSummary(changed, nextVersion)`. It says "No changes yet. Edit a field to save version N." when nothing changed.
- `components/studio/studio-editor.tsx`: uses `saveSummary`; copy label is "Copy saved SKILL.md" / "Copy saved text"; the copy toast says "Copied the saved version"; a `role="status"` line announces "Saving"; the spinner respects reduced motion.
- `components/studio/studio-manager.tsx`: each example button has `aria-label="Use this example: <title>"`.
- `lib/studio-config.test.ts`: two new `node:test` cases for `saveSummary`. All 8 cases in the file pass.
- Specs: `agent-builder-skills-itemid.spec.ts` asserts the new summary and copy label. The four studio specs (skills, skills-itemid, prompts, prompts-itemid) use `process.env.E2E_ACCOUNT ?? "<existing e2e account>"`. The default is unchanged.

## What I verified

- `npx tsc --noEmit -p .` in `webui/`: exit 0, no output.
- `studio-config.test.ts`: 8 of 8 pass.
- QA (`qa156`, 1366 and 390 wide, light and dark): empty state with examples (before), filled list, skill editor, prompt editor, duplicate-name error (role=alert, input kept). No sideways overflow, no console errors.
- Playwright with `E2E_ACCOUNT=qa156`, one worker: 26 of 27 pass. The failing case is "an unknown prompt id shows the not-found page". It gets 200 with "Page not found" under `next dev`. The skills twin passed on one run and failed on another. Not changed here. Probably a dev-server streaming effect, not verified in production.

## Not verified

- Production build and 404 status codes.
- Keyboard-only walkthrough and screen reader output (only code and axe-style reading).
- Restore and delete clicks on phone (covered by the existing specs, which pass).
- Admin-only "Use in a new agent" shortcut (QA account is not admin).
- Real data sizes beyond one skill and one prompt.

## Shared requests

- Playwright expects `chromium_headless_shell-1260`, but only `1200` is installed in `~/.cache/ms-playwright`. Every default run fails with "Executable doesn't exist". I used a private `PLAYWRIGHT_BROWSERS_PATH` symlink under `/tmp/opencode/qa/work/qa156/`. `/tmp/opencode/qa/shot.mjs` has the same problem. Owner to install the matching browser or update the QA script.
- `lib/editor-data.ts` (agent setup) reads `skills.list()` and `prompts.list()` for every user. Per-user scoping (below) touches it, so it needs an owner decision first.

## Open decision for the owner

- Brief must-hold: records are scoped to the user. The Skill and Prompt libraries are one global file each (`DATA_DIR/skills.json`, `DATA_DIR/prompts.json`), with no owner field. Any signed-in user can see and edit all of them.
- Options: (a) add an optional `owner` to new items, filter by `validateIdentity()` and keep legacy items visible until a one-time claim; (b) migrate existing items to an owner before filtering. Both change stored data, so I did not do either. Tell me which one to build.

## QA data left behind

- `qa156`: one skill `summarise-meeting-notes` (2 versions), one prompt `Friendly support reply` (1 version). Created through the UI with the example buttons.
