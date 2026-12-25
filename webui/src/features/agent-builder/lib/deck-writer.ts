/**
 * Schemas and instructions for "Build with AI": a short idea becomes a deck of cards, and one card
 * can be rewritten on its own. Server only: used by actions/deck-actions.ts through runStructured().
 */
import "server-only";
import { z } from "zod";

export const DECK_WRITER_TEMPERATURE = 0.7;

const CARD_RULES =
  "Write in the second person ('You ...') and in the language of the idea. Be specific to this agent, not generic. Use short sentences or '- ' bullets. Do not use headings.";

export const DECK_INSTRUCTIONS = `You design AI agents. Turn the user's idea into the cards of a character sheet. Together the cards are the agent's instructions, so keep all of them under 350 words. ${CARD_RULES} When answers to earlier questions are given, follow them. When cards to keep are given, make the other cards agree with them.`;

export const deckSchema = z.object({
  name: z.string().describe("A short agent name, under 60 characters."),
  description: z.string().describe("One sentence saying what the agent helps with."),
  avatar: z.string().describe("A single emoji for the agent."),
  role: z.string().describe("Who the agent is and whom it helps. Starts with 'You are'."),
  goal: z.string().describe("What a good conversation achieves."),
  style: z.string().describe("Personality, tone, and reply length."),
  rules: z.string().describe("Three to five things it always does, as '- ' bullets."),
  never: z.string().describe("Two to four things it must not do, as '- ' bullets."),
  examples: z.string().describe("One short example: a 'User:' line and a 'You:' reply."),
  starters: z.string().describe("Up to four first messages a user might send, one per line."),
  questions: z.string().describe("Up to three short questions whose answers would most improve the agent, one per line."),
});

export const CARD_INSTRUCTIONS = `You revise one card of an AI agent's character sheet. Return only the new text of that card, under 120 words. Apply the change request. Keep what the request does not ask to change and stay consistent with the other cards. If the card is empty, write it. ${CARD_RULES}`;

export const cardSchema = z.object({
  text: z.string().describe("The new text of the card, with no heading."),
});
