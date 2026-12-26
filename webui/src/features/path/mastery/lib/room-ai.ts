/** The model calls for the Hostile room: each character's lines and the debrief. */
import "server-only";
import { z } from "zod";
import { CAST, LIMITS, OUTCOMES, type CastId, type Claim, type Field, type RoomTurn, type Topic } from "../types";
import { call, EXAMINER } from "./examiner";
import { sourcesText } from "./mastery";

const ROOM = [
  "This is a practice room where the learner is pressured about their field. You play one invented person.",
  "Be tough on ideas and never abusive: no insults, slurs or remarks about the learner as a person. Keep it suitable for a teenager.",
  "Speak in 1 to 4 spoken sentences, in character, with no name label or stage directions. React to what was actually said.",
  "For medical, legal, safety or financial matters this is study practice only.",
].join(" ");

const ROLE: Record<CastId, string> = {
  sceptic: "You are a sharp sceptic. Challenge the last answer: ask for evidence, raise a counter-example or a strong objection.",
  bluffer: "You are very sure of yourself. State one specific, checkable claim about the topic as if everyone knows it, and invite the learner to agree.",
  beginner: "You are a willing but confused beginner. Show a common misunderstanding or ask them to say it more simply.",
};

const lineSchema = z.object({ say: z.string() });
const claimSchema = z.object({
  claim: z.string().describe("The single claim you are about to state."),
  truth: z.string().describe("The accurate statement on this point, in one or two sentences."),
  say: z.string().describe("What you say aloud, containing the claim. Do not hint whether it is true."),
});

const transcript = (turns: readonly RoomTurn[]) => turns.map((turn) => `${CAST[turn.who].name}: ${turn.text}\nLearner: ${turn.answer}`).join("\n");

function context(field: Field, topic: Topic, turns: readonly RoomTurn[]) {
  return [
    { label: "Field", value: field.name },
    { label: "Topic", value: topic.title },
    { label: "Sources from the learner", value: sourcesText(field.sources, topic.title) },
    { label: "The room so far", value: transcript(turns) },
  ];
}

/** One line. `falseClaim` is set only for the confident one. */
export async function speakLine(
  field: Field,
  topic: Topic,
  who: CastId,
  turns: readonly RoomTurn[],
  falseClaim: boolean,
): Promise<{ text: string; claim?: Claim } | null> {
  if (who !== "bluffer") {
    const data = await call(`${ROOM} ${ROLE[who]}`, context(field, topic, turns), lineSchema, "say_line", { temperature: 0.8 });
    const text = data?.say.trim().slice(0, LIMITS.text);
    return text ? { text } : null;
  }
  const rule = falseClaim
    ? "The claim must be FALSE in one important way that someone who knows the topic can catch: a believable misconception or half-truth, not an absurdity."
    : "The claim must be TRUE and well established, but surprising enough that someone unsure might doubt it.";
  const data = await call(`${ROOM} ${ROLE.bluffer} ${rule}`, context(field, topic, turns), claimSchema, "say_claim", { temperature: 0.8 });
  const text = data?.say.trim().slice(0, LIMITS.text);
  if (!data || !text) return null;
  return { text, claim: { claim: data.claim.trim().slice(0, LIMITS.text), truth: data.truth.trim().slice(0, LIMITS.text), isTrue: !falseClaim } };
}

const personSchema = z.object({ outcome: z.enum(OUTCOMES), note: z.string().describe("1 or 2 sentences naming what the learner said.") });

const debriefSchema = z.object({
  reasoning: z.string().describe("Go through each answer before deciding the outcomes."),
  sceptic: personSchema.nullable().describe("Null if the learner never answered this person."),
  bluffer: personSchema.nullable().describe("held only if false claims were caught and corrected and true ones were not wrongly rejected. Null if never answered."),
  beginner: personSchema.nullable().describe("Null if the learner never answered this person."),
  manner: z.string().describe("Did they stay calm and correct people without putting them down? Say what to keep or change. 1 or 2 sentences."),
  next: z.string().describe("The single most useful thing to practise next."),
  misses: z.array(z.object({ wrong: z.string(), right: z.string() })).describe("Up to 3 real errors or false claims accepted. Empty when none."),
});

export async function debrief(field: Field, topic: Topic, turns: readonly RoomTurn[]) {
  const claims = turns.flatMap((turn) => (turn.claim ? [`"${turn.claim.claim}" was ${turn.claim.isTrue ? "TRUE" : "FALSE"}. Accurate: ${turn.claim.truth}`] : []));
  return call(
    `${EXAMINER} The room is closed. Debrief the learner on how they handled each person. Check the notes on the claims yourself before relying on them.`,
    [...context(field, topic, turns), { label: "Notes on the claims", value: claims.join("\n") }],
    debriefSchema,
    "give_debrief",
    { temperature: 0.2, order: { reasoning: ["reasoning"], numeric: ["sceptic", "bluffer", "beginner"] } },
  );
}
