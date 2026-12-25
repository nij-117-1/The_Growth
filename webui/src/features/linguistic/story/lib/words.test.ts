import { test } from "node:test";
import assert from "node:assert/strict";
import { pickStoryWords, usedWords } from "./words";

const word = (text: string, language = "Japanese", box = 0) => ({ text, language, box, meaning: "m" });

test("picks one language and skips long entries", () => {
  const picked = pickStoryWords([word("水"), word("eau", "French"), word("あ".repeat(41)), word("駅")], "japanese", 5);
  assert.deepEqual(picked.map((item) => item.text).sort(), ["水", "駅"].sort());
});

test("reports only words present in the story", () => {
  assert.deepEqual(usedWords([word("水"), word("駅")], "水をください。").map((item) => item.text), ["水"]);
});
