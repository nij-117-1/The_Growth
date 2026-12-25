/**
 * Tests for Deep mode with a scripted model. Run from webui/ with:
 *   node -e "require('jiti')(process.cwd())('./src/features/reader/lib/agent.test.ts')"
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { contentsText, MAX_STEPS, runAgent, ToolsUnsupportedError, WEB_READS, WEB_SEARCHES, type AgentInput, type Web } from "./agent";
import type { AskEvent } from "./ask";
import { htmlToText } from "./html-text";

type Turn = { text?: string; call?: [string, object] };
type Request = { tool_choice: string; tools: unknown[]; messages: { role: string; content?: unknown }[] };

function setup(script: (step: number) => Turn, web: Web | null = null) {
  const requests: Request[] = [];
  const events: AskEvent[] = [];
  const create = async (body: Request) => {
    requests.push(structuredClone(body));
    const turn = script(requests.length - 1);
    return (async function* () {
      if (turn.text) yield { choices: [{ delta: { content: turn.text } }] };
      if (turn.call) {
        const args = JSON.stringify(turn.call[1]);
        // Arguments arrive in pieces, as they do from a real model.
        yield { choices: [{ delta: { tool_calls: [{ index: 0, id: "c", function: { name: turn.call[0], arguments: args.slice(0, 3) } }] } }] };
        yield { choices: [{ delta: { tool_calls: [{ index: 0, function: { arguments: args.slice(3) } }] } }] };
      }
    })();
  };
  const input: AgentInput = {
    client: { chat: { completions: { create } } } as unknown as AgentInput["client"],
    model: "m", messages: [], texts: ["intro", "Attila died that night", ""], outline: [], web,
    send: (event) => events.push(event), signal: new AbortController().signal,
  };
  const lastResult = () => String(requests.at(-1)?.messages.at(-1)?.content);
  return { input, requests, events, lastResult };
}

test("searches, reads, answers and reports the pages read", async () => {
  const turns: Turn[] = [
    { text: "Let me look.", call: ["search_book", { query: "die" }] },
    { call: ["read_pages", { from: 2, to: 99 }] },
    { text: "At night [p. 2]." },
  ];
  const { input, events, requests } = setup((step) => turns[step]);
  assert.deepEqual(await runAgent(input), [2]);
  assert.match(String(requests[1].messages.at(-1)?.content), /^Page 2: Attila died/);
  assert.ok(events.some((e) => e.type === "reset"));
  assert.equal(events.at(-1)?.type, "delta");
});

test("stops after the step limit and then answers without tools", async () => {
  const { input, requests } = setup(() => ({ call: ["get_contents", {}] }));
  await assert.rejects(runAgent(input), /did not finish/);
  assert.equal(requests.length, MAX_STEPS + 1);
  assert.equal(requests.at(-1)?.tool_choice, "none");
});

test("no web tools are offered unless web search is on", async () => {
  const { input, requests } = setup(() => ({ text: "answer" }));
  await runAgent(input);
  assert.equal(requests[0].tools.length, 3);
});

test("only links from a search can be read, and the counts are capped", async () => {
  const read: string[] = [];
  const web: Web = {
    search: async () => [{ title: "t", url: "https://a.example/", snippet: "s" }],
    read: async (url) => (read.push(url), "page"),
  };
  const turns: Turn[] = [
    { call: ["read_web_page", { url: "https://evil.example/?q=secret" }] },
    { call: ["web_search", { query: "x" }] },
    { call: ["read_web_page", { url: "https://a.example/" }] },
    { call: ["read_web_page", { url: "https://a.example/" }] },
    { call: ["read_web_page", { url: "https://a.example/" }] },
    { text: "done" },
  ];
  await runAgent(setup((step) => turns[step], web).input);
  assert.deepEqual(read, Array(Math.min(WEB_READS, 3)).fill("https://a.example/"));

  const searches: string[] = [];
  const counted: Web = { search: async (q) => (searches.push(q), []), read: async () => "" };
  const many: Turn[] = Array.from({ length: WEB_SEARCHES + 1 }, () => ({ call: ["web_search", { query: "x" }] }));
  await runAgent(setup((step) => many[step] ?? { text: "ok" }, counted).input);
  assert.equal(searches.length, WEB_SEARCHES);
});

test("web tools do nothing when web search is off", async () => {
  const turns: Turn[] = [{ call: ["web_search", { query: "x" }] }, { text: "ok" }];
  const { input, lastResult } = setup((step) => turns[step]);
  await runAgent(input);
  assert.equal(lastResult(), "There is no such tool.");
});

test("a model without tool support is reported", async () => {
  const { input } = setup(() => ({}));
  input.client = {
    chat: { completions: { create: async () => Promise.reject(Object.assign(new Error("no"), { status: 400 })) } },
  } as unknown as AgentInput["client"];
  await assert.rejects(runAgent(input), ToolsUnsupportedError);
});

test("contents and web pages become plain text", () => {
  const text = contentsText([{ title: "A", depth: 0, page: 1 }, { title: "B", depth: 0, page: 5 }], 9);
  assert.equal(text, "A (pages 1 to 4)\nB (pages 5 to 9)");
  assert.equal(htmlToText("<head><title>x</title></head><p>a &amp; b</p><script>bad()</script><p>c&#33;</p>"), "a & b\nc!");
});
