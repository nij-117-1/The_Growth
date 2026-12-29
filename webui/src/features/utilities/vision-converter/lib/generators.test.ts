import { test } from "node:test";
import assert from "node:assert/strict";
import { convertImage } from "./generators";
import { DEFAULT_INSTRUCTION } from "./validate";
import type { VisionConvertInput } from "../types";

type Captured = { model: string; messages: Array<{ role: string; content: unknown }>; tools: unknown[] };

/** A fake OpenAI-compatible client. Replies with one tool call carrying `args`, and records each request. */
function fakeClient(args: string | string[]) {
  const replies = Array.isArray(args) ? [...args] : [args];
  const requests: Captured[] = [];
  const client = {
    chat: {
      completions: {
        create: async (request: Captured) => {
          requests.push(request);
          const next = replies.length > 1 ? replies.shift()! : replies[0];
          return {
            choices: [
              {
                finish_reason: "tool_calls",
                message: {
                  role: "assistant",
                  content: null,
                  tool_calls: [{ id: "call_1", type: "function", function: { name: "return_markdown", arguments: next } }],
                },
              },
            ],
          };
        },
      },
    },
  };
  return { client, requests };
}

const IMAGE = { mimeType: "image/jpeg", base64: "QUJD" };
const input = (over: Partial<VisionConvertInput> = {}): VisionConvertInput => ({ image: IMAGE, instruction: "", ...over });

test("happy path: the model's Markdown is returned", async () => {
  const { client } = fakeClient(JSON.stringify({ markdownOutput: "# Shopping\n- eggs" }));
  assert.equal(await convertImage(client as never, "m", input()), "# Shopping\n- eggs");
});

test("happy path: a ```markdown fence from the model is removed before return", async () => {
  const { client } = fakeClient(JSON.stringify({ markdownOutput: "```markdown\n| a | b |\n```" }));
  assert.equal(await convertImage(client as never, "m", input()), "| a | b |");
});

test("happy path: the image is sent as a data URL and the instruction is passed to the model", async () => {
  const { client, requests } = fakeClient(JSON.stringify({ markdownOutput: "ok" }));
  await convertImage(client as never, "vision-model", input({ instruction: "  Only the title  " }));
  const [request] = requests;
  assert.equal(request.model, "vision-model");
  assert.equal(request.tools.length, 1);
  const userText = JSON.stringify(request.messages[1].content);
  assert.ok(userText.includes("data:image/jpeg;base64,QUJD"), "image data URL sent");
  assert.ok(userText.includes("Only the title"), "trimmed instruction sent");
  assert.ok(!userText.includes("  Only the title  "), "instruction is trimmed");
});

test("empty state: a blank instruction falls back to the default", async () => {
  const { client, requests } = fakeClient(JSON.stringify({ markdownOutput: "ok" }));
  await convertImage(client as never, "m", input({ instruction: "   " }));
  assert.ok(JSON.stringify(requests[0].messages[1].content).includes(DEFAULT_INSTRUCTION));
});

test("error path: no image is rejected before any model call", async () => {
  const { client, requests } = fakeClient(JSON.stringify({ markdownOutput: "ok" }));
  await assert.rejects(convertImage(client as never, "m", input({ image: null })), {
    message: "Choose an image to convert first.",
  });
  assert.equal(requests.length, 0);
});

test("error path: an over-long instruction is rejected before any model call", async () => {
  const { client, requests } = fakeClient(JSON.stringify({ markdownOutput: "ok" }));
  await assert.rejects(convertImage(client as never, "m", input({ instruction: "x".repeat(1001) })), {
    message: "Instruction must be 1000 characters or fewer.",
  });
  assert.equal(requests.length, 0);
});

test("error path: a reply without the required tool becomes a thrown error, not Markdown", async () => {
  const requests: unknown[] = [];
  const client = {
    chat: {
      completions: {
        create: async (request: unknown) => {
          requests.push(request);
          return { choices: [{ finish_reason: "stop", message: { role: "assistant", content: "Sure!" } }] };
        },
      },
    },
  };
  await assert.rejects(convertImage(client as never, "m", input()), {
    message: "The model did not call the required tool.",
  });
});

test("error path: invalid tool JSON is reported, not returned as text", async () => {
  const { client } = fakeClient("{not json");
  await assert.rejects(convertImage(client as never, "m", input()), {
    message: /not valid JSON/,
  });
});

test("error path: a missing markdownOutput field is reported as a schema problem", async () => {
  const { client } = fakeClient(JSON.stringify({ wrong: "x" }));
  await assert.rejects(convertImage(client as never, "m", input()), { message: /markdownOutput/ });
});
