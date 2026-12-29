/**
 * Run from webui/:
 *   node /tmp/opencode/run-test.cjs src/features/practice/cross-examine/lib/model.test.ts
 * A fake OpenAI-style client answers each forced tool call, so no network or model is used.
 */
import assert from "node:assert/strict";
import { test } from "node:test";
import type OpenAI from "openai";
import { askWitness, judgeAccount, nextQuestion, writeCase, type Model } from "./model";
import { toSecretCase } from "./case";
import type { CoverDraft, Draft, Exchange, Reply } from "../types";

type Call = { tool: string; body: string };

/** Answers every forced tool call with what `reply` returns for that tool. */
function fakeModel(reply: (tool: string) => unknown, calls: Call[] = []): Model {
  const client = {
    chat: {
      completions: {
        create: async (req: { tools: { function: { name: string } }[]; messages: unknown[] }) => {
          const tool = req.tools[0]!.function.name;
          calls.push({ tool, body: JSON.stringify(req.messages) });
          const answer = reply(tool);
          const raw = typeof answer === "string" ? answer : JSON.stringify(answer);
          return {
            choices: [{ finish_reason: "tool_calls", message: { role: "assistant", content: null, tool_calls: [{ id: "c1", type: "function", function: { name: tool, arguments: raw } }] } }],
          };
        },
      },
    },
  };
  return { client: client as unknown as OpenAI, modelName: "test-model" };
}

const witness = (name: string, account: string) => ({ name, role: "clerk", statement: ["I was at my desk.", "I saw nobody.", "I locked up at six."], account });

/** Liar is witness 2 (Ben), sentence 3 is the lie, evidence 1 breaks it. Witness 3 (Cara) is the honest mistake. */
const draft = (over: Partial<Draft> = {}): Draft => ({
  truth: "TRUTH-MARKER the safe was opened by night staff",
  plan: { lie: "l", slip: "s" },
  title: "The Missing Key",
  incident: "A key went missing from the office safe.",
  evidence: [
    { source: "Door log", text: "Ben's badge opened the office at 1:20." },
    { source: "Rota", text: "Cara worked the early shift." },
    { source: "Camera", text: "The corridor was empty at noon." },
    { source: "Memo", text: "The safe was checked on Monday." },
  ],
  witnesses: [witness("Ann", "ANN-ACCOUNT"), witness("Ben", "BEN-ACCOUNT"), witness("Cara", "CARA-ACCOUNT")],
  lie_why: "LIEWHY-MARKER the door log breaks it.",
  mistake_why: "Cara misread the rota.",
  cracking_question: "Q-MARKER when did you arrive?",
  liar: 2,
  lie_sentence: 3,
  lie_evidence: 1,
  mistaken: 3,
  ...over,
});

const solution = (over: Record<string, unknown> = {}) => ({ reasoning: "compared each sentence", sound: true, liar: 2, sentence: 3, evidence: 1, ...over });

const request = { setting: "Office", level: "Easy" } as const;

test("a case the solver agrees with is returned with its key on the right people and proof", async () => {
  const model = fakeModel((tool) => (tool === "return_case" ? draft() : solution()));
  const secret = await writeCase(model, request);
  assert.equal(secret.witnesses[secret.key.liar]!.name, "Ben");
  assert.equal(secret.key.sentence, 2);
  assert.equal(secret.evidence[secret.key.evidence]!.source, "Door log");
  assert.equal(secret.witnesses[secret.mistaken]!.name, "Cara");
});

test("the solver never sees the truth or the answer key", async () => {
  const calls: Call[] = [];
  await writeCase(fakeModel((tool) => (tool === "return_case" ? draft() : solution()), calls), request);
  const solver = calls.filter((c) => c.tool === "return_solution");
  assert.ok(solver.length > 0);
  for (const call of solver) {
    for (const hidden of ["TRUTH-MARKER", "LIEWHY-MARKER", "Q-MARKER", "Cara misread"]) assert.ok(!call.body.includes(hidden), hidden);
  }
});

test("a case the solver or the key rejects is never returned", async () => {
  const cases: [string, (tool: string) => unknown][] = [
    ["solver picks another sentence", (tool) => (tool === "return_case" ? draft() : solution({ sentence: 1 }))],
    ["solver says the story is unsound", (tool) => (tool === "return_case" ? draft() : solution({ sound: false }))],
    ["solver names the wrong witness", (tool) => (tool === "return_case" ? draft() : solution({ liar: 1 }))],
    ["key points at a missing witness", (tool) => (tool === "return_case" ? draft({ liar: 9 }) : solution())],
  ];
  for (const [name, reply] of cases) {
    await assert.rejects(writeCase(fakeModel(reply), request), (error: Error) => error.message === "No case passed the fairness check. Try again.", name);
  }
});

test("tool arguments that are not JSON give a plain message, not a crash", async () => {
  const model = fakeModel(() => "not json");
  await assert.rejects(writeCase(model, request), (error: Error) => error.message === "missing fields: truth, plan, lie_why, mistake_why, liar, lie_sentence, lie_evidence, mistaken");
});

test("a provider failure shows a fixed message and does not echo the provider text", async () => {
  const client = {
    chat: { completions: { create: async () => { throw new Error("upstream 401 key-leak-PROVIDER-TEXT"); } } },
  };
  const model = { client: client as unknown as OpenAI, modelName: "test-model" };
  await assert.rejects(writeCase(model, request), (error: Error) => {
    assert.ok(!error.message.includes("PROVIDER-TEXT"));
    assert.match(error.message, /AI request failed/);
    return true;
  });
});

test("an invalid draft is retried once and then reported", async () => {
  const calls: Call[] = [];
  const model = fakeModel((tool) => (tool === "return_case" ? { title: "missing everything" } : solution()), calls);
  await assert.rejects(writeCase(model, request), (error: Error) => error.message === "missing fields: truth, plan, lie_why, mistake_why, liar, lie_sentence, lie_evidence, mistaken");
  assert.ok(calls.some((c) => c.tool === "return_case" && c.body.includes("Validation failed:")), "the retry carries the validation error");
});

const secretCase = () => toSecretCase(draft())!;

test("the witness is told only its own account, never the truth or the other witnesses", async () => {
  const calls: Call[] = [];
  const history: Exchange[] = [
    { witness: 0, question: "Where were you?", answer: "EARLIER-ANN-ANSWER" },
    { witness: 1, question: "Where were you?", answer: "EARLIER-BEN-ANSWER" },
  ];
  const answer = await askWitness(fakeModel(() => ({ answer: "I was at my desk." }), calls), secretCase(), 1, "Did you leave?", history);
  assert.equal(answer, "I was at my desk.");
  const sent = calls[0]!.body;
  assert.ok(sent.includes("BEN-ACCOUNT"));
  for (const hidden of ["TRUTH-MARKER", "LIEWHY-MARKER", "Q-MARKER", "ANN-ACCOUNT", "CARA-ACCOUNT", "EARLIER-ANN-ANSWER", "Cara misread"]) {
    assert.ok(!sent.includes(hidden), hidden);
  }
  assert.ok(sent.includes("EARLIER-BEN-ANSWER"));
});

const coverDraft = (): CoverDraft => ({
  title: "Late Shift",
  incident: "A file was copied after hours.",
  secret: "SECRET-MARKER you copied the file at nine.",
  shown: [
    { source: "Log", text: "A copy job ran at 21:04." },
    { source: "Badge", text: "A badge opened the store room." },
  ],
  held: [{ source: "Photo", text: "HELD-MARKER a photo shows a coat on a hook." }],
});

test("the interrogator sees the evidence, including what the suspect has not seen, but never the secret", async () => {
  const calls: Call[] = [];
  const replies: Reply[] = [{ question: "Where were you?", answer: "At home." }];
  const question = await nextQuestion(fakeModel(() => ({ question: "What did you do at nine?" }), calls), coverDraft(), "I was at home.", replies);
  assert.equal(question, "What did you do at nine?");
  const sent = calls[0]!.body;
  assert.ok(sent.includes("HELD-MARKER") && sent.includes("A copy job ran at 21:04."));
  assert.ok(!sent.includes("SECRET-MARKER"));
});

test("a clash with two real quotes is caught, and the held evidence is returned with the verdict", async () => {
  const cover = coverDraft();
  const verdict = await judgeAccount(
    fakeModel(() => ({ reasoning: "r", admission: "", clashes: [{ why: "w", your_quote: "I was at home", other_quote: "A copy job ran at 21:04" }], advice: "a" })),
    cover,
    "I was at home.",
    [],
  );
  assert.equal(verdict.outcome, "caught");
  assert.deepEqual(verdict.held, cover.held);
});

test("an invented quote from the judge does not catch the suspect", async () => {
  const verdict = await judgeAccount(
    fakeModel(() => ({ reasoning: "r", admission: "", clashes: [{ why: "w", your_quote: "I was at home", other_quote: "the camera saw you at the door" }], advice: "a" })),
    coverDraft(),
    "I was at home.",
    [],
  );
  assert.equal(verdict.outcome, "believed");
});

test("the judge gets the held evidence too, and an admission only counts if the suspect said it", async () => {
  const calls: Call[] = [];
  const verdict = await judgeAccount(
    fakeModel(() => ({ reasoning: "r", admission: "I copied the file", clashes: [], advice: "a" }), calls),
    coverDraft(),
    "I was at home.",
    [],
  );
  assert.ok(calls[0]!.body.includes("HELD-MARKER"));
  assert.equal(verdict.admission, "");
  assert.equal(verdict.outcome, "believed");
});
