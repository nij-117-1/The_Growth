/**
 * Tests for The Edge's server actions. Sign-in and the model are stubbed, so no request context and no
 * real model are needed. Run from webui/ with:
 *   node /tmp/opencode/run-test.cjs src/features/gym/edge/actions.test.ts
 */
import { before, test } from "node:test";
import assert from "node:assert/strict";
import { updateUserData } from "@/features/user-data/lib/user-data-store";
import type { Line } from "./lib/ladder";

let signedInAs = "edge-alice";
let modelDown = false;
let verdictMet = true;
let modelCalls = 0;
let judged = "";

const fakeClient = {
  chat: {
    completions: {
      create: async (request: { tools: { function: { name: string } }[]; messages: { content: unknown }[] }) => {
        modelCalls++;
        if (modelDown) throw new Error("secret provider detail");
        const name = request.tools[0].function.name;
        const text = String(request.messages[1].content);
        if (name === "give_verdict") judged = text;
        const ids = [...text.matchAll(/^(\w+): /gm)].map((match) => match[1]);
        const args = name === "give_task" ? { task: "Explain DNS." } : { checks: ids.map((id) => ({ id, note: "seen", met: verdictMet })) };
        return { choices: [{ finish_reason: "stop", message: { role: "assistant", tool_calls: [{ id: "c1", type: "function", function: { name, arguments: JSON.stringify(args) } }] } }] };
      },
    },
  },
};

let actions: typeof import("./actions");
before(async () => {
  const guard = (await import("@/features/identity/lib/auth-guard")) as unknown as { validateIdentity: unknown };
  guard.validateIdentity = async () => ({ username: signedInAs, email: "", groups: [], mustChangePassword: false });
  const llm = (await import("@/features/ai/lib/llm")) as unknown as { getLlmForCurrentUser: unknown };
  llm.getLlmForCurrentUser = async () => ({ client: fakeClient, modelName: "fake" });
  actions = await import("./actions");
});

function data<T>(result: { ok: true; data: T } | { ok: false; error: string }): T {
  if (!result.ok) assert.fail(result.error);
  return result.data;
}

async function newLine(user: string): Promise<string> {
  signedInAs = user;
  modelDown = false;
  verdictMet = true;
  return data(await actions.addLineAction("Explaining")).id;
}

test("a blank name is refused, and the number of lines is capped", async () => {
  signedInAs = "edge-cap";
  assert.equal((await actions.addLineAction("   ")).ok, false);
  for (let i = 0; i < 12; i++) data(await actions.addLineAction(`skill ${i}`));
  assert.equal((await actions.addLineAction("one too many")).ok, false);
  assert.equal(data(await actions.listLinesAction()).length, 12);
});

test("another user cannot see, start, answer or remove my line", async () => {
  const id = await newLine("edge-owner");
  signedInAs = "edge-intruder";
  assert.deepEqual(data(await actions.listLinesAction()), []);
  assert.equal((await actions.startBarAction(id, true)).ok, false);
  assert.equal((await actions.submitBarAction(id, "x")).ok, false);
  await actions.removeLineAction(id);
  signedInAs = "edge-owner";
  assert.equal(data(await actions.listLinesAction()).length, 1);
});

test("starting twice keeps the same bar, so a task cannot be rerolled", async () => {
  const id = await newLine("edge-reroll");
  const first = data(await actions.startBarAction(id, false));
  const calls = modelCalls;
  const second = data(await actions.startBarAction(id, true));
  assert.equal(second.open?.startedAt, first.open?.startedAt);
  assert.equal(second.open?.call, false);
  assert.equal(modelCalls, calls);
  assert.ok(first.secondsLeft > 290 && first.secondsLeft <= 300);
});

test("clearing raises the line, missing does not lower it", async () => {
  const id = await newLine("edge-climb");
  data(await actions.startBarAction(id, false));
  const cleared = data(await actions.submitBarAction(id, "Names become numbers."));
  assert.equal(cleared.proven, 1);
  assert.equal(cleared.open, null);
  data(await actions.startBarAction(id, true));
  verdictMet = false;
  const missed = data(await actions.submitBarAction(id, "Names become numbers."));
  assert.equal(missed.proven, 1);
  assert.equal(missed.history[0].level, 2);
  assert.equal(missed.history[0].cleared, false);
});

test("an empty answer leaves the bar open and unsent", async () => {
  const id = await newLine("edge-empty");
  data(await actions.startBarAction(id, true));
  assert.equal((await actions.submitBarAction(id, "  ")).ok, false);
  assert.equal(data(await actions.listLinesAction())[0].open?.submittedAt, null);
});

test("a failed judging call keeps the first answer and time, and hides the provider's error", async () => {
  const id = await newLine("edge-retry");
  data(await actions.startBarAction(id, true));
  modelDown = true;
  const failed = await actions.submitBarAction(id, "first answer");
  assert.equal(failed.ok, false);
  if (!failed.ok) assert.doesNotMatch(failed.error, /secret/);
  const sentAt = data(await actions.listLinesAction())[0].open?.submittedAt;
  assert.ok(sentAt);
  modelDown = false;
  const done = data(await actions.submitBarAction(id, "a better answer written later"));
  assert.match(judged, /first answer/);
  assert.equal(done.history[0].response, "first answer");
});

test("a late answer is not cleared even when every rule is met", async () => {
  const id = await newLine("edge-late");
  data(await actions.startBarAction(id, true));
  await updateUserData<Line[]>("edge-late", "gym.edge", [], (lines) =>
    lines.map((line) => ({ ...line, open: { ...line.open!, startedAt: new Date(Date.now() - 400_000).toISOString() } })),
  );
  const result = data(await actions.submitBarAction(id, "too slow"));
  assert.equal(result.proven, 0);
  assert.equal(result.history[0].checks.find((check) => check.id === "time")?.met, false);
});

test("giving up is recorded as a miss", async () => {
  const id = await newLine("edge-stop");
  data(await actions.startBarAction(id, true));
  const stopped = data(await actions.giveUpAction(id));
  assert.equal(stopped.proven, 0);
  assert.equal(stopped.history[0].cleared, false);
});

test("the drill checks only a rule that broke, and saves nothing", async () => {
  const id = await newLine("edge-drill");
  data(await actions.startBarAction(id, true));
  verdictMet = false;
  data(await actions.submitBarAction(id, "vague"));
  const before = data(await actions.listLinesAction())[0];
  assert.equal((await actions.drillAction(id, "time", "again")).ok, false);
  assert.equal((await actions.drillAction(id, "plain", "again")).ok, false);
  verdictMet = true;
  assert.equal(data(await actions.drillAction(id, "answers", "sharper")).met, true);
  assert.deepEqual(data(await actions.listLinesAction())[0], before);
});
