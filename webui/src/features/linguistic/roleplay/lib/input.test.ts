import { test } from "node:test";
import assert from "node:assert/strict";
import { z } from "zod";
import { parseOrThrow, priorTurns, transcriptText } from "./input";
import type { ChatMessage } from "../types";

test("parseOrThrow returns the parsed value or throws the given message", () => {
  const schema = z.object({ n: z.number().int() });
  assert.deepEqual(parseOrThrow(schema, { n: 4 }, "bad"), { n: 4 });
  assert.throws(() => parseOrThrow(schema, { n: "4" }, "Check the number"), { message: "Check the number" });
  assert.throws(() => parseOrThrow(schema, { n: 1.5 }, "Check the number"), { message: "Check the number" });
  assert.throws(() => parseOrThrow(schema, null, "Missing"), { message: "Missing" });
});

test("transcriptText labels the speakers and skips empty lines", () => {
  const cases: [ChatMessage[], string][] = [
    [[], ""],
    [
      [
        { role: "assistant", content: "  Bonjour  " },
        { role: "user", content: "   " },
        { role: "USER", content: "Salut" },
        { role: "Assistant", content: "Ça va ?" },
      ],
      "Character: Bonjour\nLearner: Salut\nCharacter: Ça va ?",
    ],
  ];
  for (const [history, expected] of cases) assert.equal(transcriptText(history), expected);
});

test("priorTurns drops the latest message only when the history already ends with it", () => {
  const history: ChatMessage[] = [
    { role: "assistant", content: "Hi" },
    { role: "user", content: "Hello " },
  ];
  assert.deepEqual(priorTurns(history, " Hello"), [{ role: "assistant", content: "Hi" }]);

  assert.deepEqual(priorTurns(history, "Something else"), history);
  assert.deepEqual(priorTurns([], "Hello"), []);
  const endsWithAssistant: ChatMessage[] = [{ role: "assistant", content: "Hello" }];
  assert.deepEqual(priorTurns(endsWithAssistant, "Hello"), endsWithAssistant);
});
