// src/features/linguistic/simulator/lib/signatures.ts
/**
 * Instructions and output schemas for the Simulator model calls. Ports the two DSPy signatures
 * in Backend/linguistic/simulator/services.py (SituationSimulator and SituationalChat). The
 * docstring becomes the instruction and the field descriptions become the rules. Reasoning fields
 * come first in each output.
 */
import { z } from "zod";

export const SIMULATION_INSTRUCTIONS = `You are an advanced behavioral simulation engine. Given a specific persona, a scenario, and the user's input, you work out the most logical and character-consistent course of action.
- thought_process: a detailed chain of thought explaining WHY the persona chooses this action.
- chosen_action: a description of the physical or verbal action the persona takes.
- response_dialogue: the actual words the persona says, in character.
- emotional_state: the persona's internal feeling or mood after this interaction.
- Use "Additional context" for background, history, or environmental factors, if it is given.
- Use "Run ID" to keep this run distinct from others.`;

export const simulationSchema = z.object({
  thought_process: z.string().min(1).max(3000),
  chosen_action: z.string().min(1).max(1000),
  response_dialogue: z.string().min(1).max(2000),
  emotional_state: z.string().min(1).max(500),
});

export const CHAT_TURN_INSTRUCTIONS = `You are an AI character in a specific scenario. Analyse the chat history and the current situation to decide what to do next. Stay strictly in character based on the persona.
- thought: your internal reasoning. Why are you saying this, and what are you feeling?
- dialogue: your response to the user, written in character.
- Speakers in "Chat history" are labelled "User" and "Assistant". Continue the conversation from the latest "User input".`;

export const chatTurnSchema = z.object({
  thought: z.string().min(1).max(2000),
  dialogue: z.string().min(1).max(2000),
});
