# Change guides

One guide per area of the app: what changes on each page, and how. A subagent building a step in `../STEPS.md` reads its step card, then the guide for the pages it touches.

## Which file wins

1. `../GAME_RULES.md` for rules and numbers.
2. `../STEPS.md` for order, ownership and "done when".
3. These guides for page detail. `DESIGN.md` for looks and layout.

A guide never adds a rule or a step. If something is missing or conflicts, write it under "Open questions" in the guide.

## Shared building blocks

Use these names. Do not invent a second version of one.

- **Finish panel:** the one ending of a training app (XP and why, area raised, quest progress, one next step). Step S04.
- **Skill switch:** "For <skill> | General", with the subskill choice. Steps S04C and S04D.
- **Practice/Test switch:** test mode has a clock, no hints, one try. Steps F3 and S04E.
- **Help buttons:** "Hint (fewer XP)", "Try again (fewer XP)", "Show the answer". Step F3.
- **Handoff:** the next step carries topic, skill and subskill in the address. Step S04.
- **Choose-first page:** cards to pick an activity, for groups in `../MERGE_MAP.md`.
- **Tabs page:** `ToolTabsHub`, for views of the same thing.
- **Time beat:** time tracking only, never scored. Step S03.

## Format of an area guide

File: `changes/<area>.md`. No tables. Short plain sentences.

Start with:

- **Area:** what it covers, and its routes.
- **Common changes:** what applies to most pages here, said once.

Then one section per page or sub-page:

```
## /route — Name
- Today: what it does now, in one or two lines.
- Code: the main files, under webui/src/.
- Loop: Plan, Learn, Practise, Prove, Review, or none.
- XP: what is recorded (proof, difficulty, log key), or "none" and why.
- Skill: skill switch and subskill yes or no. Practice/Test yes or no.
- Merge: group id and "only if approved", or none.
- Change: checklist of concrete changes, each naming the file or component.
- Design: which blocks and layout from DESIGN.md, phone and desktop.
- Step: the card in STEPS.md that builds it (F1-F3, S.., W..), or "no step yet".
- Done when: how to check it.
```

A page that needs no change gets one line: `## /route — Name: no change (reason)`. A redirect or alias gets one line too.

End with **Open questions**.

## Rules for writers

- Read the code before describing it. Write "not checked" for what you did not open.
- Every route in your list appears once.
- A merge is approved only when `../MERGE_DECISIONS.md` says `yes`.
- Never open `.env` files or user data.
