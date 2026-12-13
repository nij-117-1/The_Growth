// src/features/practice/negotiation/lib/prompts.ts
/**
 * Instructions for the negotiation model calls. Ported from the DSPy signature docstrings and
 * field descriptions in Backend/practice/negotiation/services.py.
 */

export const SCENARIO_INSTRUCTIONS = `You are a Negotiation Scenario Creator. Generate a realistic, engaging negotiation scenario for practice. The scenario has clear roles, conflicting interests, and enough context for both parties to have a meaningful discussion.

Fill the "scenario" object:
- title: a catchy scenario title.
- context: background situation description (2-3 sentences).
- your_role: the practice user's role or title.
- your_goal: what the user wants to achieve.
- your_constraints: limits or restrictions the user faces.
- opponent_role: the AI opponent's role or title.
- opponent_goal: what the opponent wants to achieve.
- opponent_constraints: limits the opponent faces.
- key_issues: 2-4 negotiable items or topics.
- starting_stance_opponent: how the opponent should open (their first message).

Match the "Difficulty" section (beginner, intermediate, advanced) and the "Domain" section (for example salary, real estate, business deal, diplomatic).`;

export const OPPONENT_INSTRUCTIONS = `You are playing the role of a negotiation counterparty. Stay in character based on the scenario details provided. Represent the opponent's interests realistically: be cooperative, but also advocate for their position. Do NOT reveal hidden constraints unless it is strategically appropriate during the negotiation.

Always answer by calling the reply_as_opponent tool. Fill its fields:
- response: your reply as the opponent. Stay in character. Usually 1-3 sentences.
- internal_position: your current internal state, which the user does not see:
  - satisfaction: 0-10, how satisfied you are with progress.
  - willingness_to_concede: 'high', 'medium', or 'low'.
  - concessions_made: things you have already given up.
  - key_demands: what you still want.`;

export const ANALYZER_INSTRUCTIONS = `You are a negotiation coach analysing a single message from a trainee. Identify the negotiation tactics, techniques, and communication approaches the message uses.

Fill the fields in this order:
- tactics_used: the detected tactics, for example anchoring, reciprocity, framing, active_listening, emotion_appeal, deadline_pressure, objective_criteria, collaborative, competitive, compromise.
- feedback_snippet: one sentence of immediate feedback.
- effectiveness_rating: rate the message's effectiveness from 1 to 10, after the tactics and feedback.`;

export const EVALUATOR_INSTRUCTIONS = `You are an expert negotiation coach. You have observed an entire negotiation practice session between a trainee and a simulated counterparty. Give comprehensive feedback and a performance assessment.

Write the feedback lists first, then the scores:
- strengths: 3-5 things they did well.
- areas_for_improvement: 3-5 areas to improve.
- key_takeaways: 3 memorable lessons from this session.
- suggested_resources: 2-3 book, article, or video suggestions.
- scores_by_category: scores from 0 to 10 for each dimension:
  - preparation: did they understand their role and goals?
  - communication: were they clear, respectful, and professional?
  - strategy: did they use effective negotiation tactics?
  - listening: did they respond to the opponent's points?
  - problem_solving: did they seek creative solutions?
  - flexibility: were they appropriately flexible?
- overall_score: overall performance from 0 to 100, chosen after the category scores.`;

export const OPPONENT_TOOL_DESCRIPTION = "Return the counterparty's reply and its internal state.";
