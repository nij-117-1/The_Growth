# Food
Status: proposed merge G31
Address: /personal/food-diary

## Purpose
A person opens it to log what they eat, check a food or label, or decide what to cook.

## What is inside
Tabs. The page opens on Diary.

- Diary: `/personal/food-diary`. After consent, log meals and supplements, see day and week nutrients and a calorie target. Can delete all its data.
- Nutrition: `/personal/nutrition`. AI estimate of nutrients from a label, photo or list. Keeps recent checks in the browser.
- Ingredients: `/personal/ingredients`. AI check of ingredients from a photo or text. Keeps a draft and last result.
- Recipes: `/personal/recipe-finder`. Recipes from a photo or list of food, cook mode, and "made it" saved to a cookbook.

New with the merge: a scanned meal or a cooked recipe can be added to the diary.

## Design
Tabs page (`ToolTabsHub`) in the calm variant (`../changes/DESIGN.md` section 3).

```
Phone                  Desktop
┌ Food ───────────┐    ┌ Food ───────────────────────────┐
│ [Diary][Nutr..] │    │ [Diary][Nutrition][Ingr][Rec]   │
│ Day summary     │    │ Day, meals      | Vitamins,     │
│ Meals  [Add]    │    │ [Add meal]      | minerals      │
│ Nutrients       │    │ Week summary                    │
│ Week            │    │ Your data                       │
└─────────────────┘    └─────────────────────────────────┘
```

- Main button: add a meal (Diary), or run the check or recipe search (other tabs).
- Empty: "No nutrient check yet", "No recipes yet", "No analysis yet", each with an example. Diary says how to add a first meal.
- Loading: "Loading your food diary…", or the AI step by name. Typed input stays.
- Error: what failed, that input is kept, and a way to try again.
- Done: "Saved." AI results are labelled "Made by AI". No Finish panel or XP.

## Flow
1. Open the diary. Accept the consent notice once.
2. Add a meal, or check a food or find a recipe on another tab.
3. Review the numbers.
4. On a result, choose "Add to diary", check the estimate, save. Next step: see the day in the Diary.

## Connections
- Comes from: `/personal/body` (body.md), "Food diary", nothing passed.
- Between tabs: a checked result or cooked dish passes its estimated numbers to the diary's own save action, after the person confirms. Nothing travels in the address.
- A dish has no nutrient numbers today, so an estimate is made and reviewed first.
- Goes to: `/gym/x/studio-making-cooking` (no spec file) from Recipes, for cooking practice with feedback. Nothing passed.
- Reads: diary records, consent, target, cookbook, browser drafts.
- Writes log: `food-day:<day>` once a day, `scored: false`. `tools:dish:<id>` for a cooked dish. Nutrition and Ingredients log nothing. No learning notes.

## Skill and modes
None. Food is health data and a tool. No skill switch, subskill, Practice/Test or hints. The Skill Guide never uses food data.

## If the merge is rejected
Four separate pages stay. Nothing changes on Nutrition, Ingredients or Recipes except what the dish rule decides. "Add to diary" is not built. The diary entry still becomes unscored.

## Build
- `../STEPS.md`: S02 (diary unscored), W08 (merge and "Add to diary").
- Guide: `../changes/personal.md`, food sections.

## Done when
- A food day logs once with 0 XP.
- Nothing reaches the diary without consent and a person's confirmation.
- An added meal appears once.
- The cookbook still opens and a saved dish logs once.
- Every tab works from its direct and old address.

## Discussion points
- Is a cooked dish "food"? Proposal: yes, unscored (suggested, not decided). Other: it stays a tick in Life and work, as today.
- "Add to diary" for a dish. Proposal: estimate, then review. Other: no link for dishes, only for nutrition checks.
- Calm look. Proposal: yes (suggested, not decided in the open questions). Other: normal tool look.
- Menu place. Proposal: Tools only links to it under `/personal` (suggested, not decided). Other: move the address.

## Decisions
