# v3.2 plan

## Goal

Make XP and skill tracking correct first, then add the Skill/General switch, subskills, Test mode, and trials with ranks.

## Where we are

Built: XP and overall level, skills, skill boards, and a simple daily list on the activity log page.

Not built: new XP rules, subskills, Test mode, trials, ranks, time tracking, fixed daily quests.

## Phases

Each phase should work on its own before the next starts.

1. **Activity log.** A real "no skill" value, a skill that stays fixed on an entry, and the new fields. Everything else depends on this.
2. **XP rules v2.** Bonus by difficulty and result, help costs, repeat caps, unscored entries, one entry per round, scores worked out on the server.
3. **Skill and General switch.** Including what the AI is sent.
4. **Subskills.** List, stages, the Subskills page.
5. **Test mode.** Server clock, one try.
6. **Trials and ranks.** Learning notes, Examiner, Judge, rank storage, starting check.

Separate, at any point:

- Time tracking.
- Combining apps (`app.md`) and agents (`agent.md`), starting with Test as the model app. Merge an app before adding the switch or Test mode to it, so that work is done once.

Later, not planned yet: daily quests from the Coach, expedition, Skill Guide, Profile page, growth check.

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
