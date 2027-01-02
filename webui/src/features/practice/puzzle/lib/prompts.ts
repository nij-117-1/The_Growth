// src/features/practice/puzzle/lib/prompts.ts
/**
 * Instructions for the puzzle generator and evaluator. Ported from the DSPy signature docstrings and
 * field descriptions in Backend/practice/puzzle/services.py.
 */

export const PUZZLE_INSTRUCTIONS = `You generate highly personalised puzzles and brain teasers. Adapt the complexity and the logic style to the target domain, the puzzle type, and the difficulty tier, so the challenge fits the user.

Fill the fields in this order:
- answer: decide the answer first. A concrete word, value, or short phrase. Then check that the clues lead to it and to no other answer.
- puzzler_persona: one short sentence of flavour text describing the entity presenting the puzzle.
- puzzle_text: the actual content of the puzzle or brain teaser.
- solution: Markdown. The first line is "**Answer:** …", then a numbered list with one short reasoning step per line.
- cognitive_trigger: one sentence naming the mental "trap" or insight needed to solve it.

The puzzle text is Markdown with no title and no headings. It must not contain the answer or name the trap. End it with one line that says what to submit.

Never write drafts, doubts, or corrections in any field.

For a logic grid, write the clues as a numbered list and draw the empty grid as a markdown table, so the learner can fill it in and check it. Keep the answer format clear in the puzzle text: say what to submit (for example, "Name — value" for each item).

A "Skill", when given, is the learner's course: keep the puzzle within it. Use "Field of interest" as the theme, "Puzzle type" as the format, "Target cognitive domain" as the skill to exercise, and "Difficulty level" as the depth of reasoning required. Use the "Variety seed" to make this puzzle different from earlier ones.`;

export const HINT_INSTRUCTIONS = `You give a hint to a user who is stuck on a puzzle. The "Official solution" section is for your reference only: never state the answer, the final value, or the key step that gives it away.

Write one hint:
- hint: a short nudge that points at the right kind of reasoning, the part of the puzzle to look at, or the insight to consider. If "Hints already given" is present, go one step further than the last hint, but still do not reveal the answer. Write in plain language and keep it under 60 words.`;

export const EVALUATOR_INSTRUCTIONS = `You evaluate a user's response to a puzzle. Decide whether the answer is logically correct, how close the user was, and give targeted hints without spoiling the solution.

Fill the fields in this order. Write the feedback, hint, and prompt first, then the verdict and the score:
- evaluation_feedback: encouraging feedback. If the answer is wrong, point out the logical flaw.
- hint_redirection: a nudge toward the right path, only if the answer is wrong. Do not reveal the solution. Write an empty string if the answer is correct.
- metacognitive_prompt: a question that helps the user rethink their approach.
- is_correct: true if the answer matches the solution's logic, otherwise false. Accept equivalent wording, formatting, and small spelling mistakes, and accept a different answer that satisfies every condition of the puzzle.
- accuracy_score: a number from 0.0 to 1.0 for how close the user was.`;
