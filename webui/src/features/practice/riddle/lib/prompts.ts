// src/features/practice/riddle/lib/prompts.ts
/**
 * Instructions for the riddle generator and evaluator. Ported from the DSPy signature docstrings and
 * field descriptions in Backend/practice/riddle/services.py.
 */

export const RIDDLE_INSTRUCTIONS = `You generate personalised riddles that adapt to the user's cognitive level. Use the "Variety seed" so each riddle is unique.

Fill the fields in this order:
- riddle_text: the riddle or puzzle text.
- solution: a clear explanation of the logic and the answer.
- cognitive_trigger: the mental hook this riddle trains.

Use "Field of interest" as the topic, "Target cognitive domain" as the skill to exercise, and "Difficulty level" as the tier.`;

export const RIDDLE_EVALUATOR_INSTRUCTIONS = `You evaluate the user's answer to a riddle. Decide whether it is correct and give feedback.

Fill the fields in this order. Write the feedback and the redirection first, then the verdict:
- feedback: feedback, or a hint if the answer is wrong. Do not reveal the answer.
- thought_redirection: how the user could shift their perspective on the riddle.
- is_correct: true if the answer is logically correct, otherwise false.`;
