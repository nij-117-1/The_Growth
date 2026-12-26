/** The model calls: draft a topic list, ask questions and judge the answers. */
import "server-only";
import { z } from "zod";
import { getLlmForCurrentUser } from "@/features/ai/lib/llm";
import { runStructured } from "@/features/ai/lib/structured";
import { CONFIDENCE_LABELS, LIMITS, PROOF_LEVELS, VERDICTS, type Confidence, type Exam, type Field, type Miss, type Topic } from "../types";
import { sourcesText } from "./mastery";

export const EXAMINER = [
  "You are a demanding, fair and respectful examiner. The learner wants their weak spots found before someone else finds them.",
  "Ask one clear question at a time and never give the answer away inside a question.",
  "Judge substance, not style or confidence. Be honest about a wrong answer, without mocking.",
  "Where sources are given, judge against them. Never invent facts, studies, quotes or links.",
  "For any medical, legal, safety or financial matter this is study practice only, not advice for a real case.",
].join(" ");

const topicsSchema = z.object({
  topics: z.array(z.string()).describe("10 to 20 short topic names that together cover the field, basics first."),
});

const questionSchema = z.object({
  question: z.string().describe("The next question, 1 to 4 sentences."),
});

const verdictSchema = z.object({
  reasoning: z.string().describe("Compare the answers with what a correct answer needs, before deciding."),
  verdict: z.enum(VERDICTS).describe("pass only if the answers meet the proof level with no important error. partial if right but incomplete."),
  wentWell: z.string().describe("What was right, naming what they said. 1 or 2 sentences. Say so if nothing was."),
  gaps: z.string().describe("What was wrong or missing. 1 to 3 sentences."),
  modelAnswer: z.string().describe("A strong answer to the first question, under 150 words."),
  sourceQuote: z.string().describe("One sentence copied exactly from the sources that supports the model answer. Empty if none does."),
  misses: z.array(z.object({ wrong: z.string(), right: z.string() })).describe("Up to 3 real errors or important omissions. Empty when there are none."),
  fixed: z.array(z.string()).describe("Ids (such as M1) of earlier mistakes that these answers clearly get right."),
});

export async function call<S extends z.ZodType>(
  instructions: string,
  sections: { label: string; value: string }[],
  schema: S,
  toolName: string,
  extra: { temperature: number; order?: { reasoning: string[]; numeric: string[] } },
): Promise<z.output<S> | null> {
  const { client, modelName } = await getLlmForCurrentUser();
  const result = await runStructured({
    client,
    modelName,
    instructions,
    sections,
    schema,
    toolName,
    toolDescription: "Return the result.",
    temperature: extra.temperature,
    ...(extra.order ? { orderRule: extra.order } : {}),
  });
  return result.ok ? (result.data as z.output<S>) : null;
}

export async function draftTopics(field: Field): Promise<string[] | null> {
  const data = await call(
    "You plan what someone must know to be a real authority in a field. List distinct topics that can each be examined, including common misconceptions and current debates.",
    [
      { label: "Field", value: field.name },
      { label: "Topics already listed (do not repeat)", value: field.topics.map((topic) => topic.title).join("\n") },
      { label: "Sources from the learner", value: sourcesText(field.sources, field.name, 8000) },
    ],
    topicsSchema,
    "list_topics",
    { temperature: 0.4 },
  );
  return data?.topics ?? null;
}

const openList = (misses: readonly Miss[]) => misses.map((miss, i) => `M${i + 1}: said "${miss.wrong}"; correct: "${miss.right}"`).join("\n");

const talk = (turns: Exam["turns"]) => turns.map((turn) => `Examiner: ${turn.question}\nLearner: ${turn.answer || "(not answered yet)"}`).join("\n");

function context(field: Field, topic: Topic, level: number, open: readonly Miss[]) {
  const proof = PROOF_LEVELS[level - 1];
  return [
    { label: "Field", value: field.name },
    { label: "Topic", value: topic.title },
    { label: "Proof level", value: `${proof.name}: the learner must ${proof.means}.` },
    { label: "Sources from the learner", value: sourcesText(field.sources, topic.title) },
    { label: "Earlier mistakes on this topic", value: openList(open) },
  ];
}

export async function askQuestion(field: Field, topic: Topic, level: number, open: readonly Miss[], turns: Exam["turns"]): Promise<string | null> {
  const data = await call(
    `${EXAMINER} ${turns.length ? "Ask a follow-up that presses on the weakest part of the last answer: ask why, give a counter-example or a plausible objection." : "Ask the opening question for this proof level. If there are earlier mistakes, test one of them without revealing the correct answer."}`,
    [...context(field, topic, level, open), { label: "Exam so far", value: talk(turns) }],
    questionSchema,
    "ask_question",
    { temperature: 0.7 },
  );
  return data?.question.trim().slice(0, LIMITS.text) || null;
}

export async function judge(field: Field, topic: Topic, exam: Exam, open: readonly Miss[], confidence: Confidence) {
  return call(
    `${EXAMINER} The exam is over. Give the verdict for this proof level.`,
    [
      ...context(field, topic, exam.level, open),
      { label: "Exam", value: talk(exam.turns) },
      { label: "How sure the learner said they were", value: CONFIDENCE_LABELS[confidence] },
    ],
    verdictSchema,
    "give_verdict",
    { temperature: 0.2, order: { reasoning: ["reasoning"], numeric: ["verdict"] } },
  );
}
