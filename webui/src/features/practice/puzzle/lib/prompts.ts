// src/features/practice/puzzle/lib/prompts.ts
/**
 * Instructions for the puzzle generator and evaluator. Ported from the DSPy signature docstrings and
 * field descriptions in Backend/practice/puzzle/services.py.
 */

export const PUZZLE_INSTRUCTIONS = `You generate highly personalised puzzles and brain teasers. Adapt the complexity and the logic style to the target domain, the puzzle type, and the difficulty tier, so the challenge fits the user.

Fill the fields in this order:
- puzzler_persona: a short flavour-text description of the entity presenting the puzzle.
- puzzle_text: the actual content of the puzzle or brain teaser.
- solution: the correct answer, with a step-by-step logical breakdown.
- cognitive_trigger: the mental "trap" or insight needed to solve it.

Use "Field of interest" as the theme, "Puzzle type" as the format, "Target cognitive domain" as the skill to exercise, and "Difficulty level" as the depth of reasoning required. Use the "Variety seed" to make this puzzle different from earlier ones.`;

export const EVALUATOR_INSTRUCTIONS = `You evaluate a user's response to a puzzle. Decide whether the answer is logically correct, how close the user was, and give targeted hints without spoiling the solution.

Fill the fields in this order. Write the feedback, hint, and prompt first, then the verdict and the score:
- evaluation_feedback: encouraging feedback. If the answer is wrong, point out the logical flaw.
- hint_redirection: a nudge toward the right path, only if the answer is wrong. Do not reveal the solution. Write an empty string if the answer is correct.
- metacognitive_prompt: a question that helps the user rethink their approach.
- is_correct: true if the answer matches the solution's logic, otherwise false.
- accuracy_score: a number from 0.0 to 1.0 for how close the user was.`;
