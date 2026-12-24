/**
 * Pure helpers that tell the model who is in the room. Stored sessions are unchanged: everything is
 * built from the scenario and the chat already on them.
 */
import type { ExecutiveEqSession } from "../types";

/** How many recent chat lines the coach and the reply suggestion see. */
const RECENT_LINES = 6;

/** The NPC's identity and the user's role, for the NPC turn. */
export function characterSheet({ scenario }: ExecutiveEqSession): string {
  const npc = scenario.npc_profile;
  return [
    `You are ${npc.name ?? "the counterpart"}${npc.title ? `, ${npc.title}` : ""}.`,
    npc.personality && `Personality: ${npc.personality}`,
    npc.hidden_motive && `Hidden motive: ${npc.hidden_motive}`,
    npc.tell && `Tell: ${npc.tell}`,
    `The user's role: ${scenario.user_role}.`,
    `Difficulty: ${scenario.difficulty_level}.`,
  ]
    .filter(Boolean)
    .join("\n");
}

/**
 * The meeting as the coach needs it: the user's role and goal, the scene and the recent lines.
 * `includeMotive` is off for reply suggestions, so a suggestion cannot give the motive away.
 */
export function meetingContext(session: ExecutiveEqSession, includeMotive: boolean): string {
  const { scenario } = session;
  const npc = scenario.npc_profile;
  const recent = session.chatHistory
    .slice(-RECENT_LINES)
    .map((message) => `${message.role === "user" ? "User" : "NPC"}: ${message.content}`);
  return [
    `User's role: ${scenario.user_role}`,
    `User's strategic goal: ${scenario.narrative_arc}`,
    `Difficulty: ${scenario.difficulty_level}`,
    `Counterpart: ${npc.name ?? "NPC"}${npc.title ? `, ${npc.title}` : ""}`,
    includeMotive && npc.hidden_motive ? `Counterpart's hidden motive: ${npc.hidden_motive}` : "",
    `Stakes: ${scenario.initial_stakes}`,
    `Scene now: ${session.scenarioContext}`,
    "Recent conversation:",
    ...recent,
  ]
    .filter(Boolean)
    .join("\n");
}
