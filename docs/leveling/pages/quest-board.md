# Quest board
Status: proposed merge G01
Address: `/dashboard`

## Purpose
A person opens it to see where they stand and what to do now.

## What is inside
Not tabs and not choose first. Three "do this today" apps become sources of quests on Today.
- Daily brain session, `/think/session`: review, memory and thinking in three steps. Logs nothing itself. Step S11 replaces it with the Expedition (learn, practise, prove one topic).
- Task of the Day, `/create/daily-task`: small tasks for the active skill. Mark done or skip. Keeps its pain and safety rules and its history. A side quest.
- Challenge Giver, `/test-yourself/challenges`: writes challenges, keeps them, checks an answer. Keeps saved challenges. A side quest.

If approved, these pages stay reachable from a quest and leave the catalogue.
`/dashboard?view=skill` (one board per skill, its active apps) stays as the second view.

## Design
Rules: "Quests" in [GAME_RULES](../GAME_RULES.md). Looks: "Status window", "Quest card" and "Today" in [DESIGN](../changes/DESIGN.md). Shared: Handoff, Finish panel on the apps it opens.
```
Desktop                                  Phone
[ Status window: skill, rank, level, time ]   [ Status ]
[ Duty ]   [ Growth ]   [ Proof ]             [ Duty   Start ]
[ Main quest | Stressed now ]                 [ Growth ]
[ General practice, goal, list, rest ]        [ Proof ]
                                              [ Main quest, rest ]
```
- Main button: "Start" on the first open quest. Each quest has "Swap", one swap a day.
- Status and first quest show without scrolling, on a phone and at 1366 by 768.
- Empty: "Nothing planned. Add a skill or a task." with both links.
- Loading: three skeleton cards, "Choosing today's quests".
- Error: a failed source gives fewer cards and says so. Never a zero in place of unknown.
- Done: card marked "Done". All three: "Day complete. Rest counts too."
- Classic: "Today's list" in plain words.

## Flow
1. Open Today. The three quests are fixed when the day is first opened.
2. Press "Start". The app opens with the topic, skill and subskill.
3. Finish the work. The app shows the Finish panel with quest progress.
4. The quest completes from the log, never by a click. Next offer: the next open quest.

## Connections
- Comes from: sign in and `/` ([system-pages](system-pages.md)); "Back to Today" on any Finish panel; [skill-record](skill-record.md).
- Goes to, with `?skill=`, `?sub=` and `?topic=` where they apply:
  - Duty: [tasks](tasks.md) `/tasks`, [habits](habits.md) `/tasks/daily-schedule`, [review](review.md) `/remember/memory-revision`.
  - Growth and Proof: the skill's active apps, such as [test](test.md) `/test-yourself/mcq`.
  - Main quest: [goals](goals.md) `/path/map`.
  - "Stressed now": [feel](feel.md) `/personal/feel/stress`.
  - Status window: [skill-record](skill-record.md) `/skills/<id>`, [progress](progress.md) `/growth`, [skills](skills.md) `/skills`.
- Reads: activity log, time log, active apps of the skill, tasks, habits, due reviews, My Path stage, learning notes.
- Writes: the `quests` store (skill, day, three quests, match rules, swap). Log entry `quest:daily:<day>`, proof `session`, when all three are done.

## Retired pages
Only if the owner agrees (part E of [MERGE_MAP](../MERGE_MAP.md), step S12).
- `/path` (Today's Training): becomes a quest that opens the session. The session page stays. Which address it keeps is open; `/path` (suggested, not decided).
- `/path` siblings stay: map in [goals](goals.md), `/path/known` in [career](career.md), `/path/recovery` in [body](body.md), `/path/coach` in [path-coach](path-coach.md).
- `/gym`: redirects, and its exercise picker feeds the quests. `/gym/x/[id]` and `/gym/work` stay. `/gym/edge` is covered in [skill-record](skill-record.md), `/gym/progress` in [progress](progress.md).
- `/gym` redirect target: `/dashboard` (suggested, not decided).

## Skill and modes
The board plans for the active skill. It has no Skill switch, Practice/Test switch or hints of its own. Links it makes open apps in Skill mode. A Proof quest may open Test mode. The "General practice" section links without `?skill=`.

## If the merge is rejected
The three pages keep their own menu entries. Today still shows the three quests (step S06 does not depend on G01). The pages are linked as side quests and take `?topic=` and the Finish panel. `/think/session` still becomes the Expedition in S11.

## Build
Steps S04C, S06, S09, S11, S13 in [STEPS](../STEPS.md). Guides: [core](../changes/core.md), [think](../changes/think.md), [create](../changes/create.md), [remember-test](../changes/remember-test.md).
Task of the Day and Challenge Giver have no step yet.

## Done when
- [ ] Status and first quest show without scrolling on a phone and at 1366 by 768.
- [ ] Reloading does not change today's quests.
- [ ] Work done in an app completes its quest without a click.
- [ ] An app that is switched off never appears in a new plan.
- [ ] Two skills have two plans, and switching back shows the first unchanged.
- [ ] The three source pages still open from their quests.

## Discussion points
- Task of the Day "done": session, 20 XP (suggested, not decided). Other: a tick, 5 XP, as today.
- Source pages: leave the catalogue once approved. Other: keep menu entries beside the quests.
- `/gym`: retire it (suggested, not decided). Other: keep it as the Mind Gym home.

## Decisions
