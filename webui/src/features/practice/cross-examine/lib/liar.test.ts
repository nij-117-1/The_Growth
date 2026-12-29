/**
 * Run from webui/:
 *   node -e "require('jiti')(process.cwd())('./src/features/practice/cross-examine/lib/liar.test.ts')"
 */
import assert from "node:assert/strict";
import { test } from "node:test";
import { isDodge, judge } from "./liar";
import type { Judgement } from "../types";

const said = ["I left at 1:00 and never came back.", "I was at lunch."];
const evidence = ["Door log: your badge opened the office at 1:20."];
const result = (your_quote: string, other_quote: string, admission = ""): Judgement => ({
  reasoning: "",
  admission,
  clashes: [{ why: "w", your_quote, other_quote }],
  advice: "a",
});

test("a clash with two real quotes catches you", () => {
  assert.ok(judge(result("never came back.", "your badge opened the office at 1:20"), said, evidence).outcome === "caught");
  assert.ok(judge(result("I was at lunch", "I left at 1:00"), said, evidence).outcome === "caught");
});

test("invented, tiny or repeated quotes do not count", () => {
  for (const [mine, other] of [
    ["I went home", "your badge opened"],
    ["never came back", "the camera saw you"],
    ["I", "your badge opened"],
    ["I was at lunch", "I was at lunch."],
    ["your badge opened", "never came back"],
  ]) {
    assert.equal(judge(result(mine!, other!), said, evidence).outcome, "believed", `${mine} / ${other}`);
  }
});

test("an admission counts only if you said it", () => {
  assert.ok(judge({ ...result("x", "y"), admission: "I was at lunch" }, said, evidence).outcome === "caught");
  assert.equal(judge({ ...result("x", "y"), admission: "I took it" }, said, evidence).outcome, "believed");
});

test("forgetting is not a clash, but doing it often is stonewalling", () => {
  const dodge = "I really don\u2019t remember, sorry.";
  assert.ok(isDodge(dodge) && isDodge("") && !isDodge("I was at lunch."));
  const quoted = result(dodge, "your badge opened the office");
  assert.equal(judge(quoted, ["story", dodge], evidence).outcome, "believed");
  assert.equal(judge(quoted, ["story", dodge, "", "Not sure."], evidence).outcome, "stonewalled");
});
