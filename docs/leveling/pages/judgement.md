# Judgement
Status: proposed merge G11
Address: `/think/foresight-trainer`, tabs with `?tool=` (tab ids not named yet)
## Purpose
To practise a decision, spot the bias, then check real decisions.
## What is inside
Tabs.
- Foresight (`/think/foresight-trainer`): a scenario of scenes; decide, explain, get feedback and a report. Keeps past scenarios.
- Bias Trainer (`/think/bias`): answer a scenario, see the bias, say whether it caught you. Keeps rounds per skill and the interest field.
- Decision journal (`/personal/decisions`): write what you expect, later compare with what happened. Private, no AI.
## Design
Blocks: Tabs page, Skill switch (first two tabs), Finish panel (first two tabs) (`../changes/DESIGN.md`).
```
Desktop                               Phone
[Foresight|Bias|Journal]              [tabs]
 scene rail | board                   one scene at a time
 journal: list and form               form, then list
```
- Main button: send the decision (Foresight), give the verdict (Bias), save (Journal).
- Empty: setup form, or the journal form with no entries. Loading: the step is named, input stays.
- Error: what failed, what is safe, "Try again". Done: Finish panel; the journal just saves.
- The tabs keep their guard for an answer still being written.
## Flow
- Foresight: set up, answer each scene, report, Finish panel.
- Bias: get a scenario, answer, see the bias, give a verdict, Finish panel, next suggested bias.
- Journal: write the expectation, return later, record what happened.
## Connections
- Comes from: `think.md` (`/think`), `/practice`, quests and skill boards (`quest-board.md`), search and old addresses.
- Goes to: the next open quest on `/dashboard`; Bias goes on to the suggested bias.
- Reads: skill and subskill in Skill mode (Foresight and Bias only). Own histories.
- Writes: `practice:foresight:<scenario id>` (`measured`, logged when the last scene is answered), `practice:bias:<round id>` (`session`), `gym:decision:<id>` and `gym:decision-check:<id>` (`self`). All area `mind`. The journal writes no learning note and sends nothing to AI.
## Skill and modes
- Foresight and Bias: skill switch and subskill as a theme; no stage moves. Takes `?topic=`, `?skill=`, `?sub=`.
- Journal: no switch; it is about real life.
- Practice/Test: none. Hints: none.
- Foresight is AI judged; the self-ticked "what I foresaw" never changes XP. See `../GAME_RULES.md`.
## If the merge is rejected
Foresight and Bias stay on their pages with log entry and Finish panel. The journal stays at `/personal/decisions`, linked from `/think`.
## Build
`../STEPS.md` W02, S12. Guides: `../changes/think.md`, `../changes/personal.md`.
## Done when
- A finished scenario gives one entry even if the report fails.
- One judged bias round gives one entry; example rounds give none.
- Old decisions still open; saving or checking one logs once.
- No journal text reaches the AI or an address.
## Discussion points
- Is the journal part of this? MERGE_DECISIONS: "Unsure", it is personal. Proposal: third tab. Other: leave it under Personal.
- Bias Trainer XP. Proposal: flat 20, the verdict is the person's own (suggested, not decided). Other: grade it.
## Decisions
