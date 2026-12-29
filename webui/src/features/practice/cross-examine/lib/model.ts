/** The model calls for Cross-Examine. Takes a client, so it does not depend on the signed-in user. */
import "server-only";
import type OpenAI from "openai";
import { runStructured } from "@/features/ai/lib/structured";
import { UserFacingError } from "@/lib/action-result";
import {
  answerSchema, coverDraftSchema, draftSchema, judgementSchema, questionSchema, solutionSchema,
  type CaseRequest, type CoverDraft, type Exchange, type Reply, type SecretCase, type Verdict,
} from "../types";
import { judge } from "./liar";
import { shuffleCase, solverAgrees, toSecretCase } from "./case";
import {
  COVER_INSTRUCTIONS, INTERROGATOR_INSTRUCTIONS, JUDGE_INSTRUCTIONS, SOLVER_INSTRUCTIONS, WITNESS_INSTRUCTIONS, WRITER_INSTRUCTIONS,
} from "./prompts";

export interface Model {
  client: OpenAI;
  modelName: string;
}

/** Drafts written side by side, and how many such rounds to try. Most drafts pass; some do not. */
const PARALLEL_DRAFTS = 3;
const CASE_ROUNDS = 2;
const WRITER_TEMPERATURE = 0.9;
const WITNESS_TEMPERATURE = 0.3;
const INTERROGATOR_TEMPERATURE = 0.7;

const numbered = (lines: readonly string[]) => lines.map((line, i) => `${i + 1}. ${line}`).join("\n");

/** One draft and its blind check. Null when the case is not fair enough to play. */
export async function draftCase(model: Model, request: CaseRequest): Promise<SecretCase | null> {
  const written = await runStructured({
    ...model,
    instructions: WRITER_INSTRUCTIONS,
    sections: [
      { label: "Setting", value: request.setting },
      { label: "Level", value: request.level },
      { label: "Variety seed", value: globalThis.crypto.randomUUID() },
    ],
    schema: draftSchema,
    toolName: "return_case",
    toolDescription: "Return the case and its answer key.",
    orderRule: {
      reasoning: ["truth", "plan", "lie_why", "mistake_why"],
      numeric: ["liar", "lie_sentence", "lie_evidence", "mistaken"],
    },
    temperature: WRITER_TEMPERATURE,
  });
  if (!written.ok) throw new UserFacingError(written.error);
  const secret = toSecretCase(written.data);
  if (!secret) {
    console.info("[cross-examine] rejected: unusable answer key");
    return null;
  }

  const solved = await runStructured({
    ...model,
    instructions: SOLVER_INSTRUCTIONS,
    sections: [
      { label: "Incident", value: secret.incident },
      { label: "Evidence", value: numbered(secret.evidence.map((e) => `${e.source}: ${e.text}`)) },
      ...secret.witnesses.map((w, i) => ({ label: `Witness ${i + 1}: ${w.name}, ${w.role}`, value: numbered(w.statement) })),
    ],
    schema: solutionSchema,
    toolName: "return_solution",
    toolDescription: "Return the liar, the false sentence and the evidence that breaks it.",
    orderRule: { reasoning: ["reasoning"], numeric: ["liar", "sentence", "evidence"] },
    temperature: 0,
  });
  if (!solved.ok) throw new UserFacingError(solved.error);
  if (solverAgrees(secret, solved.data)) return secret;
  const { liar, sentence, evidence } = solved.data;
  console.info("[cross-examine] rejected: solver", [liar - 1, sentence - 1, evidence - 1], "key", Object.values(secret.key), "mistaken", secret.mistaken);
  return null;
}

export async function writeCase(model: Model, request: CaseRequest): Promise<SecretCase> {
  let failure: unknown;
  for (let round = 0; round < CASE_ROUNDS; round++) {
    const drafts = Array.from({ length: PARALLEL_DRAFTS }, async () => {
      const secret = await draftCase(model, request);
      if (!secret) throw new UserFacingError("No case passed the fairness check. Try again.");
      return secret;
    });
    try {
      return shuffleCase(await Promise.any(drafts));
    } catch (error) {
      failure = (error as AggregateError).errors[0];
    }
  }
  throw failure;
}

const exhibits = (list: CoverDraft["shown"]) => numbered(list.map((e) => `${e.source}: ${e.text}`));
const transcript = (story: string, replies: readonly Reply[]) => [
  { label: "The suspect's story", value: story },
  { label: "Questions and answers so far", value: replies.map((r) => `Q: ${r.question}\nA: ${r.answer || "(no answer)"}`).join("\n\n") },
];

export async function writeCover(model: Model, request: CaseRequest): Promise<CoverDraft> {
  const result = await runStructured({
    ...model,
    instructions: COVER_INSTRUCTIONS,
    sections: [
      { label: "Setting", value: request.setting },
      { label: "Level", value: request.level },
      { label: "Variety seed", value: globalThis.crypto.randomUUID() },
    ],
    schema: coverDraftSchema,
    toolName: "return_case",
    toolDescription: "Return the incident, the player's secret and the evidence.",
    temperature: WRITER_TEMPERATURE,
  });
  if (!result.ok) throw new UserFacingError(result.error);
  return result.data;
}

/** The interrogator never sees the secret, only what an investigator would have. */
export async function nextQuestion(model: Model, secret: CoverDraft, story: string, replies: readonly Reply[]): Promise<string> {
  const result = await runStructured({
    ...model,
    instructions: INTERROGATOR_INSTRUCTIONS,
    sections: [
      { label: "Incident", value: secret.incident },
      { label: "Evidence the suspect has seen", value: exhibits(secret.shown) },
      { label: "Evidence the suspect has not seen", value: exhibits(secret.held) },
      ...transcript(story, replies),
    ],
    schema: questionSchema,
    toolName: "return_question",
    toolDescription: "Return your next question.",
    temperature: INTERROGATOR_TEMPERATURE,
  });
  if (!result.ok) throw new UserFacingError(result.error);
  return result.data.question;
}

export async function judgeAccount(model: Model, secret: CoverDraft, story: string, replies: readonly Reply[]): Promise<Verdict> {
  const evidence = [...secret.shown, ...secret.held];
  const result = await runStructured({
    ...model,
    instructions: JUDGE_INSTRUCTIONS,
    sections: [{ label: "Incident", value: secret.incident }, { label: "Evidence", value: exhibits(evidence) }, ...transcript(story, replies)],
    schema: judgementSchema,
    toolName: "return_judgement",
    toolDescription: "Return the clashes, any admission and advice.",
    temperature: 0,
  });
  if (!result.ok) throw new UserFacingError(result.error);
  const said = [story, ...replies.map((r) => r.answer)];
  return { ...judge(result.data, said, evidence.map((e) => `${e.source}: ${e.text}`)), held: secret.held };
}

/** The witness sees their own account only: never the truth, the key or the other witnesses. */
export async function askWitness(
  model: Model,
  secret: SecretCase,
  witness: number,
  question: string,
  history: readonly Exchange[],
): Promise<string> {
  const person = secret.witnesses[witness]!;
  const earlier = history.filter((x) => x.witness === witness).map((x) => `Q: ${x.question}\nA: ${x.answer}`);
  const result = await runStructured({
    ...model,
    instructions: WITNESS_INSTRUCTIONS,
    sections: [
      { label: "Who you are", value: `${person.name}, ${person.role}` },
      { label: "What happened, as everyone knows it", value: secret.incident },
      { label: "Your account", value: person.account },
      { label: "Your statement", value: person.statement.join(" ") },
      { label: "Earlier questions to you", value: earlier.join("\n\n") },
      { label: "Question now", value: question },
    ],
    schema: answerSchema,
    toolName: "return_answer",
    toolDescription: "Return what the witness says.",
    temperature: WITNESS_TEMPERATURE,
  });
  if (!result.ok) throw new UserFacingError(result.error);
  return result.data.answer;
}
