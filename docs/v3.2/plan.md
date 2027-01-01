# v3.2 plan

## Goal

A new dashboard first, then the apps one by one, with XP and skill tracking that is correct.

## Where we are

Built: XP and overall level, skills, skill boards, the current dashboard, a simple daily list, and the v3.2 storage helper.

Not built: the new dashboard, new XP rules, subskills, Test mode, trials, ranks, time tracking, fixed daily quests.

## Steps

Each step should work on its own before the next starts.

1. **Base.** Skills saved the new way (`data_storage.md`), `profile.json`, and the activity log fields: a real "no skill", a skill that stays fixed, subskill, difficulty.
2. **New dashboard** (`dashboard.md`), with level, today and skills.
3. **XP rules v2.** Before the apps, so each app is connected once. The dashboard then shows area levels.
4. **Subskills.** The list and stages, shown when a skill is opened.
5. **Test app**, as the model for all apps: combined, new layout, new storage, Test mode, Skill or General switch.
6. **The other apps, one at a time**, in the order in `app.md`.
7. **Trials and ranks.** Learning notes, Examiner, Judge, starting check.
8. **Agents** (`agent.md`).

Time tracking can be added at any point.

Later, not planned yet: daily quests from the Coach, expedition, Skill Guide, Profile page, growth check.

## For each app

An app is finished when all of these are true. Then start the next one.

- [ ] Old apps combined into it, with no exercise lost.
- [ ] Fits the window (`design_standard.md`).
- [ ] Saves through the storage helper.
- [ ] Records XP with skill and subskill.
- [ ] Has the Skill or General switch, and Test mode, where it applies.
- [ ] Tests pass, and you have tried it.

## Decisions

These are my suggestions, used for now. Change any of them, then update `GAME_RULES.md`.

- [ ] Repeat cap applies to scored and session work only, not to ticks.
- [ ] In apps without Test mode, an unaided good result counts where a Test result is needed.
- [ ] Riddles, Puzzles and Guess Game never count as a good result for a trial.
- [ ] The trial entry written by a starting check earns no XP.
- [ ] Half a bonus rounds up.
- [ ] Ranks are stored on their own, not only in the activity log.

## Open questions

- [ ] Which value is `RULES_V2_FROM`, the first day of the new XP rules?
- [ ] Apps let people enter a past date. Should a backdated entry use the old rules or the new ones?
- [ ] In a combined app, does each mode count as a different app for a trial? Suggested: yes, except Logic Games.
- [ ] Which apps get the switch and Test mode, where `GAME_RULES.md` does not name them?

## Risks

- Old log entries must keep their XP. Test this before phase 2 ships.
- General mode touches every AI call that adds the active skill today.
- Trials depend on AI judging. Show the reasons and allow a new try.
