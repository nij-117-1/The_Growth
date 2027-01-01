# The Edge

## Summary

The Edge pushes one skill up a ladder of harder "bars". You name a skill (a "line"), then for each bar you make a call: will you clear it, "Yes, I will" or "Probably not". The AI writes one task for the bar, a clock starts, and you type your answer before time runs out. The AI judge then checks each rule of the bar. Time and word count are measured by the app; the other rules are judged by the AI. If every check is met, you clear the bar and the line moves up. If a rule breaks, you can drill only that rule, with a new version of your answer, and the result is not saved.

Terms:

- **Line**: one skill you are pushing (for example "saying no politely"). You can keep up to 12 lines.
- **Bar**: one level on the ladder. There are 10 levels. Each level keeps the rules of the levels below it and adds one change.
- **Proven level**: the highest bar you have cleared on a line. 0 means nothing is proven yet.
- **Call**: your prediction before the task, "Yes, I will" or "Probably not". Your calls are scored against what happened.
- **Drill**: a check of one broken rule on a new version of your answer. Nothing is saved from a drill.

## Where it is reached

- Address: `/gym/edge`.
- Navigation: **not linked from the menu**. A search of the navigation registry (`webui/src/features/navigation/lib/app-categories.ts`) and the navigation index finds no entry for `/gym/edge`. The page is reached by typing the address or a bookmark.
- Old addresses: none found for this page.
- Category: the catalogue lists it under Organise (`docs/APP_CATALOGUE.md`), but the registry does not place it in a category. This is an open question.

## Sub-apps, tabs, and modes

- **Lines** (the "Your lines" column): the list of lines, with an add form. On phones, a compact switcher above the bar.
- **The bar**: the current bar for the selected line. Three phases: the call, the attempt, and the result.
- **Drill** (inside the result): checks one broken rule on a new version of your answer.
- **All levels** (a collapsible list inside the call phase): the ten levels and their changes.

No separate addresses. Shares the page's data and design.

## Access

- Every action checks sign-in on the server (`validateIdentity()`). Lines belong to the signed-in user.
- The Edge is not tied to a master subject. Lines are not filtered by subject.
- Since the page is not in the menu, it is not shown in the Gym or Organise navigation.

## Exits and outcomes

- **Remove this line** → two taps ("Tap again to remove “<name>” and its history") → the line and its history are deleted.
- **Stop** during an attempt → two taps ("Tap again: this counts as a miss") → the bar closes as a miss.
- **Send it** → the answer is judged → the result (cleared or not).
- **Judge it again** → after a send, the judge is called again for the same answer.
- **Drill → Check this part** → one rule checked; nothing saved.
- **One more, harder** or **Your bar** → the next bar for the line.

## Index

- [architecture.md](architecture.md): parts, server and browser split, request path, AI and external calls.
- [flow.md](flow.md): the page, its phases, and page specs.
- [design.md](design.md): layout, patterns, colour roles, interaction rules.
- [data.md](data.md): lines, open bars, results, and the browser draft.
- [requirements.md](requirements.md): numbered requirements with status and checks.
- Related: [Practice Log](../practice-log/README.md), [Spaced Revision](../../remember/spaced-revision/README.md), [architecture of the webui](../../../webui/architecture.md).

## Open questions

- The catalogue says the app is "not yet linked from the menu". The code confirms no menu entry. Whether it should be linked is not stated in the code.
- The catalogue puts The Edge in Organise; the navigation registry does not list it in any category, so the sidebar placement is not confirmed.
- The judge's accuracy for non-measured rules is not tested.
- Phone layout was read from class names, not run.
