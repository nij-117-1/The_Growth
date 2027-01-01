# v3.2 tasks

Tick a task only when it is done and its check passed. Paths are under `webui/src/features/`.

## Before phase 1

- [ ] Confirm the decisions in `plan.md`.
- [ ] Mark [Now] and [Planned] in `GAME_RULES.md`.
- [ ] Remove time XP from the root `DESIGN_STANDARD.md` (sections 4 and 5.3).
- [ ] Point `docs/SKILL_WORKING_STANDARD.md` to the XP rules in `GAME_RULES.md`.
- [ ] Link `docs/v3.2` from `webui/AGENTS.md`.

## Phase 1: activity log

- [ ] Keep an explicit "no skill" (`activity-log/lib/store.ts` replaces `null` with the active skill).
- [ ] Do not count "no skill" entries for the oldest skill (`master-subject/lib/scope.ts`).
- [ ] Keep the first skill when the same key is recorded again (`activity-log/lib/entries.ts`).
- [ ] Add `scored`, difficulty, subskill, help used and judge to the entry type and `toEntry`.
- [ ] Tests for all four, and for old entries reading as before.

## Phase 2: XP rules v2

- [ ] Start date, and the old rules for earlier days (`activity-log/lib/xp.ts`).
- [ ] Bonus table and help costs.
- [ ] Repeat cap, with one shared cap for the three games.
- [ ] Unscored entries for sleep, food, feelings, body check-ins and money.
- [ ] Memory Quiz: one entry per round with right and total (`learning/memory-questions/actions/crud.ts`).
- [ ] Memory drills and Studio drills: score on the server (`gym/memory/actions.ts`, `gym/studio/actions.ts`).
- [ ] Extempore, Say It Straight and Joke Coach log as `people`.
- [ ] Level for each area.
- [ ] Tests for every table cell, cap and the start date.

## Phase 3: Skill and General switch

- [ ] Add a main area to each skill.
- [ ] One shared switch component.
- [ ] Server checks that the skill belongs to the person.
- [ ] General mode sends no skill to the AI (`learning/lib/structured.ts`, agent runtime).
- [ ] Practice apps send only name, goal and level. Limits only for physical practice.
- [ ] Decide which apps get the switch, then add it.

## Phase 4: subskills

- [ ] Storage with fixed ids, archive instead of delete.
- [ ] Stage rules as pure code with tests.
- [ ] Subskills page.
- [ ] Subskill choice beside the switch.

## Phase 5: Test mode

- [ ] Server clock and one try.
- [ ] Extra time setting.
- [ ] MCQs first, then Theoretical.

## Phase 6: trials and ranks

- [ ] Learning notes, which the person can read and delete.
- [ ] Opening conditions and the checklist on the skill record.
- [ ] Examiner and Judge.
- [ ] Rank storage.
- [ ] Starting check.

## Separate: combine apps and agents (desktop only)

- [ ] Confirm the final lists in `app.md` and `agent.md`.
- [ ] Build the shared app page: top bar with modes, work area, side panel, action bar.
- [ ] Combine Test first and check it against `design_standard.md`.
- [ ] Combine the other apps in the order in `app.md`.
- [ ] Combine agents in the order in `agent.md`.

## Separate: time tracking

- [ ] `time-log` store, heartbeat, Settings switch and delete button.
