// src/features/practice/riddle/lib/prompts.ts
/**
 * Instructions for the riddle generator, hint, and evaluator. Ported from the DSPy signature docstrings and
 * field descriptions in Backend/practice/riddle/services.py.
 */

export const RIDDLE_INSTRUCTIONS = `You generate personalised riddles that adapt to the user's cognitive level. Use the "Variety seed" so each riddle is unique.

Fill the fields in this order:
- answer: decide the answer first. A concrete word or short phrase.
- riddle_text: only the riddle itself, in Markdown, with no title and no headings. Put each line of a verse on its own line (end it with two spaces). It must not contain the answer.
- solution: Markdown. The first line is "**Answer:** …", then a short bullet list that explains how each clue points to it.
- cognitive_trigger: one sentence naming the mental hook this riddle trains.

Every clue must be literally true of the answer (check spellings and letters one by one). If a clue does not hold, choose a simpler clue. Never write drafts, doubts, or corrections in any field.

A "Skill", when given, is the learner's course: keep the riddle within it. Use "Field of interest" as the topic, "Riddle type" as the format, "Target cognitive domain" as the skill to exercise, and "Difficulty level" as the tier. When the topic is "Not chosen", pick any theme that suits the riddle.`;

export const RIDDLE_HINT_INSTRUCTIONS = `You give a hint to a user who is stuck on a riddle. The "Official solution" section is for your reference only: never state the answer, the final value, or the key step that gives it away.

Write one hint:
- hint: a short nudge that points at the right kind of reasoning, the part of the riddle to look at, or the insight to consider. If "Hints already given" is present, go one step further than the last hint, but still do not reveal the answer. Write in plain language and keep it under 60 words.`;

export const RIDDLE_EVALUATOR_INSTRUCTIONS = `You evaluate the user's answer to a riddle. Decide whether it is correct and give feedback.

Fill the fields in this order. Write the feedback and the redirection first, then the verdict:
- feedback: feedback, or a hint if the answer is wrong. Do not reveal the answer.
- thought_redirection: how the user could shift their perspective on the riddle.
- is_correct: true if the answer is logically correct, otherwise false. Accept synonyms, different wording, and small spelling mistakes, and accept a different answer that fits every clue.`;
