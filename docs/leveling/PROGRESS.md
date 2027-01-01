# Progress

Marks: [ ] waiting, [~] running, [x] done and checked, [!] partial or blocked. Only the main agent edits this file.

## Owner's answers

- Time: tracking only, no score (2026-12-31)
- Users: single user (2026-12-31)
- Subagents: do not run the app, they have few tools (2026-12-31)
- Merges: decided by a human in `MERGE_DECISIONS.md`, waiting
- Levels must mean something, and the AI may decide XP in some apps (2026-12-31)
- Order: a small first try before the rest, no building until the owner says so (2027-01-01)
- What gives XP (D6 in `README.md`): assumed, not confirmed

## Phase 1: first try (Python, MCQs)

- [x] S00 Backup and a way back: built and tested with made-up data (8 tests). Real data is `/home/weare/test2/data`; first real backup made and verified (178 files) at `/home/weare/test2/growth-backups/growth-data-20270101-040530`. The app was not running during the backup.
- [x] F1 XP for difficulty and hints: `activity-log/lib/practice-xp.ts` (rules and set scoring), log fields and same-key rule in `entries.ts`, tests in `practice-xp.test.ts` (16 pass). Old entries keep their XP; `tsc` passes. `store.test.ts` fails on `server-only` under the plain test runner, as before this step.
- [x] F2 Subskills page: `features/system/subskills/` (stage rules, list rules, ownership, store, actions, page at `/skills/<id>/subskills`, link on the skills page). 30 pure tests pass; `tsc` and eslint clean. Not yet: the browser check, AI suggestions (roadmap only for now), and the result recorder (F3).
- [!] F3 MCQs: right difficulty, hints and a timed test (owner tries it). Built: the server keeps the answer key and grades, practice hints and "Try again (fewer XP)", test mode with a server clock, one try, late rule, the gate, the log entry, the subskill result, and "Save again" after a failed save. Tests: every test file under activity-log, subskills, test-mode and the testing portal passes (225 tests), including 11 that use a real file store with made-up data. Changed from the card: extra time is on the MCQ form, not in Settings. Not checked: the screens in a browser (layout, timer display, keys), and the real model output for hints. Owner: try a practice set and a test, then write the answers in this file.

## Phase 2: foundation

- [ ] S01 Finished tasks and agent ticks reach the log
- [ ] S01A Agent work reaches the log
- [ ] S02 Rules version 2
- [ ] S03 Time invested
- [ ] S04 The System kit
- [ ] S04A The judge
- [ ] S04B Learning notes
- [ ] S04C Skill mode and General mode
- [ ] S04D Subskills in every app
- [ ] S04E Practice mode and Test mode for other apps
- [ ] S05 Prove it: three apps in a row (owner tries it)

## Phase 3: the game

- [ ] S06 Quests
- [ ] S06A Skill Guide and active apps
- [ ] S07 Trials
- [ ] S07A Starting check and growth check
- [ ] S08 Skill record
- [ ] S08A Profile
- [ ] S09 Today (owner tries it)
- [ ] S10 Progress
- [ ] S11 Expeditions
- [ ] S11A Coach as the voice of the system

## Phase 4: all apps

- [ ] W01 Think A
- [ ] W02 Think B
- [ ] W03 Communicate
- [ ] W04 Language
- [ ] W05 Create
- [ ] W06 Learn
- [ ] W07 Plan and work
- [ ] W08 Personal

## Phase 5: join it together

- [ ] S12 Integrator: one menu, old addresses
- [ ] S12A Agent merges (approved only)
- [ ] S13 The System look
- [ ] S14 Final check
