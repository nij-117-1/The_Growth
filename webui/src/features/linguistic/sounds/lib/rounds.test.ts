import assert from "node:assert/strict";
import test from "node:test";
import { ROUND_SIZE, buildRound, fromChart, fromFixedSet, isRightReading, optionLabel, type SoundItem } from "./drill";
import { FIXED_SETS, fixedSetsFor } from "./fixed-sets";
import type { SoundChart, SoundNotes } from "./prompt";

const lcg = (seed: number) => () => (seed = (seed * 48271) % 2147483647) / 2147483647;

const set = (id: string) => fromFixedSet(FIXED_SETS.find((item) => item.id === id)!);
const items = (id: string) => set(id).groups.flatMap((group) => group.items);

function item(overrides: Partial<SoundItem> & Pick<SoundItem, "char">): SoundItem {
  return {
    reading: overrides.char.toLowerCase(),
    accept: [],
    sound: overrides.char.toLowerCase(),
    say: overrides.char,
    audible: true,
    howToSay: "",
    example: `${overrides.char}-word`,
    exampleReading: "",
    exampleMeaning: "",
    ...overrides,
  };
}

const chart = (overrides: Partial<SoundChart> = {}): SoundChart => ({
  title: "Test script",
  latinScript: false,
  groups: [
    {
      title: "Group one",
      items: [
        { char: "Ⅰ", reading: " Ee ", howToSay: "Say ee.", example: "ika", exampleReading: "ee-ka", exampleMeaning: "fish" },
        { char: "Ⅱ", reading: "OO", howToSay: "", example: "", exampleReading: "", exampleMeaning: "" },
      ],
    },
  ],
  pairs: [{ a: "Ⅰ", b: "Ⅱ", tip: "Ⅰ is taller." }],
  ...overrides,
});

test("chart letters keep their native char and get a trimmed, lower-case sound", () => {
  const result = fromChart(chart());
  assert.equal(result.typable, false);
  assert.equal(result.latin, false);
  assert.equal(result.title, "Test script");
  const [first, second] = result.groups[0].items;
  assert.equal(first.sound, "ee");
  assert.equal(second.sound, "oo");
  assert.equal(first.say, "Ⅰ");
  assert.deepEqual(first.accept, []);
  assert.equal(first.audible, true);
  assert.deepEqual(result.pairs, [{ a: "Ⅰ", b: "Ⅱ", tip: "Ⅰ is taller." }]);
});

test("Latin-script charts are heard through their example word", () => {
  const result = fromChart(chart({ latinScript: true, groups: [{ title: "Sh", items: [{ char: "sh", reading: "sh", howToSay: "", example: "ship", exampleReading: "", exampleMeaning: "boat" }] }] }));
  assert.equal(result.latin, true);
  assert.equal(result.groups[0].items[0].say, "ship");
});

test("an empty chart gives no groups and no pairs", () => {
  const result = fromChart(chart({ groups: [], pairs: [] }));
  assert.deepEqual(result.groups, []);
  assert.deepEqual(result.pairs, []);
});

test("notes fill in each letter and the pair tip, whichever order the pair is written", () => {
  const notes: SoundNotes = {
    notes: [{ char: "ぬ", howToSay: "Say nu.", example: "ぬの", exampleReading: "nuno", exampleMeaning: "cloth" }],
    pairTips: [{ pair: "ぬめ", tip: "Me has a small top stroke." }],
  };
  const hiragana = fromFixedSet(FIXED_SETS.find((entry) => entry.id === "hiragana")!, notes);
  const nu = hiragana.groups.flatMap((group) => group.items).find((entry) => entry.char === "ぬ")!;
  assert.equal(nu.example, "ぬの");
  assert.equal(nu.exampleMeaning, "cloth");
  const pair = hiragana.pairs.find((entry) => entry.a === "ぬ")!;
  assert.equal(pair.tip, "Me has a small top stroke.");
});

test("letters and pairs without notes get empty help text", () => {
  const result = set("katakana");
  for (const entry of result.groups.flatMap((group) => group.items)) {
    assert.equal(entry.howToSay, "");
    assert.equal(entry.example, "");
  }
  assert.ok(result.pairs.every((pair) => pair.tip === ""));
});

test("a pair tip that names an unknown character is ignored", () => {
  const notes: SoundNotes = { notes: [], pairTips: [{ pair: "ぬ猫", tip: "not ours" }] };
  const result = fromFixedSet(FIXED_SETS.find((entry) => entry.id === "hiragana")!, notes);
  assert.ok(result.pairs.every((pair) => pair.tip !== "not ours"));
});

test("an empty pool gives an empty round", () => {
  assert.deepEqual(buildRound([], items("hiragana"), "see", false, lcg(3)), []);
});

test("a round has at most ROUND_SIZE questions", () => {
  const all = items("hiragana");
  assert.ok(all.length > ROUND_SIZE);
  assert.equal(buildRound(all, all, "see", false, lcg(11)).length, ROUND_SIZE);
});

test("a small group gives one question per letter, not more", () => {
  const three = items("hiragana").slice(0, 3);
  assert.equal(buildRound(three, three, "see", false, lcg(5)).length, 3);
});

test("letters with no reading are not asked in see mode", () => {
  const blank = item({ char: "Ⅹ", reading: "" });
  const good = item({ char: "Ⅰ" });
  const rounds = buildRound([blank, good], [blank, good], "see", false, lcg(2));
  assert.deepEqual(rounds.map((round) => round.item.char), ["Ⅰ"]);
});

test("silent signs are not asked by ear but are still asked by sight", () => {
  const silent = item({ char: "Ⅹ", audible: false, say: "" });
  const good = item({ char: "Ⅰ" });
  assert.deepEqual(buildRound([silent, good], [silent, good], "hear", false, lcg(2)).map((round) => round.item.char), ["Ⅰ"]);
  assert.deepEqual(buildRound([silent], [silent], "see", false, lcg(2)).map((round) => round.item.char), ["Ⅹ"]);
});

test("options are drawn from the pool when the group is small", () => {
  const only = item({ char: "Ⅰ" });
  const other = item({ char: "Ⅱ" });
  const [round] = buildRound([only], [only, other], "see", false, lcg(9));
  assert.equal(round.options.length, 2);
  assert.ok(round.options.includes(only) && round.options.includes(other));
});

test("options never repeat a label or a sound, even when two letters share one", () => {
  const a = item({ char: "Ⅰ", reading: "ka", sound: "k" });
  const twin = item({ char: "Ⅱ", reading: "ka", sound: "k" });
  const b = item({ char: "Ⅲ", reading: "ta", sound: "t" });
  const [round] = buildRound([a], [a, twin, b], "see", false, lcg(4));
  assert.ok(!round.options.includes(twin));
  assert.deepEqual(round.options.map((option) => option.reading).sort(), ["ka", "ta"]);
});

test("latin hear mode offers example words as choices, see mode offers readings", () => {
  const latinItem = item({ char: "sh", reading: "sh", example: "ship", say: "ship" });
  assert.equal(optionLabel(latinItem, "hear", true), "ship");
  assert.equal(optionLabel(latinItem, "see", true), "sh");
  assert.equal(optionLabel(latinItem, "hear", false), "sh");
});

test("rounds in every mode and script keep the answer among the options", () => {
  const cases: [string, "hear" | "see", boolean][] = [
    ["hiragana", "hear", false],
    ["hiragana", "see", false],
    ["hangul", "hear", false],
    ["cyrillic", "see", false],
  ];
  for (const [id, mode, latin] of cases) {
    const all = items(id);
    for (const round of buildRound(all, all, mode, latin, lcg(21))) {
      assert.ok(round.options.includes(round.item), `${id} ${mode}`);
      assert.ok(round.options.length >= 2, `${id} ${mode}`);
    }
  }
});

test("typed answers ignore case, spaces and punctuation", () => {
  const ka = item({ char: "か", reading: "ka" });
  const cases: [string, boolean][] = [
    ["ka", true],
    ["KA", true],
    ["  k a ", true],
    ["ka!", true],
    ["ｋａ", true],
    ["kaa", false],
    ["k", false],
    ["   ", false],
    ["", false],
  ];
  for (const [typed, expected] of cases) assert.equal(isRightReading(ka, typed), expected, JSON.stringify(typed));
});

test("accepted romanizations count as right, anything else does not", () => {
  const tsu = items("hiragana").find((entry) => entry.char === "つ")!;
  assert.ok(isRightReading(tsu, "tsu"));
  assert.ok(isRightReading(tsu, "tu"));
  assert.ok(!isRightReading(tsu, "su"));
});

test("Hangul ng is typed as ng, not as the word 'silent'", () => {
  const ng = items("hangul").find((entry) => entry.char === "ㅇ")!;
  assert.equal(ng.say, "앙");
  assert.ok(isRightReading(ng, "ng"));
  assert.ok(!isRightReading(ng, "silent"));
});

test("fixed sets are chosen by the words in the target language", () => {
  assert.deepEqual(fixedSetsFor("japanese").map((entry) => entry.id), ["hiragana", "katakana"]);
  assert.deepEqual(fixedSetsFor("Korean (seoul)").map((entry) => entry.id), ["hangul"]);
  assert.deepEqual(fixedSetsFor("Russian").map((entry) => entry.id), ["cyrillic"]);
  assert.deepEqual(fixedSetsFor(""), []);
});
