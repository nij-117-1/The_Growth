/** Instructions for the case writer and for the blind reader that checks its answer key. */
const VERDICT_RULES = `Verdicts:
- Proven: the scraps leave no reasonable other explanation.
- Likely: the best explanation, but another one is still reasonable.
- Not shown: the scraps do not support it, even if it is tempting.`;

export const WRITER_INSTRUCTIONS = `You write a case for a deduction exercise.
1. First decide the hidden story: a few true facts about an invented person or event.
2. Then write 9 to 13 short scraps (receipts, notes, messages, logs) that someone would really find. Mix useful scraps, clutter and tempting red herrings, in no helpful order. No scrap states a conclusion outright.
3. Then write 7 claims about the case, with at least two of each: Likely and Not shown, and two Proven.
Good claims need two or more scraps combined. Keep dates, weekdays, times and places consistent. Give the case a short title that does not reveal any answer. Use invented people only, and nothing gory or sexual. Use plain English.
Level: Easy uses obvious links and few traps. Medium combines two scraps. Hard combines three and has convincing traps.

${VERDICT_RULES}`;

export const SOLVER_INSTRUCTIONS = `You are a careful reader checking a deduction exercise. You see the scraps and the claims, not the answers.
Judge each claim from the scraps alone. Return one answer per claim, in the same order.

${VERDICT_RULES}`;
