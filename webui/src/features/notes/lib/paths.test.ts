// src/features/notes/lib/paths.test.ts
/** Path safety for notes: names, note paths, the root fence and symlink refusal. */
import { test } from "node:test";
import assert from "node:assert/strict";
import { promises as fs } from "node:fs";
import os from "node:os";
import path from "node:path";
import { absoluteFor, assertNoSymlinks, cleanSegment, isNotePath, requireNoteSegments, splitRelPath } from "./paths";

test("cleanSegment trims and accepts ordinary names", () => {
  assert.equal(cleanSegment("  Project Plan  "), "Project Plan");
  assert.equal(cleanSegment("Café 2026"), "Café 2026");
  assert.equal(cleanSegment("a".repeat(120)).length, 120);
});

test("cleanSegment rejects empty, dot and unsafe names", () => {
  const cases: [string, RegExp][] = [
    ["", /Enter a name/],
    ["   ", /Enter a name/],
    ["a".repeat(121), /up to 120/],
    [".", /cannot start with a dot/],
    ["..", /cannot start with a dot/],
    [".hidden", /cannot start with a dot/],
    ["a/b", /cannot contain/],
    ["a\\b", /cannot contain/],
    ["a:b", /cannot contain/],
    ["what?", /cannot contain/],
    ["bad\x01name", /cannot contain/],
  ];
  for (const [input, message] of cases) {
    assert.throws(() => cleanSegment(input), message, `input ${JSON.stringify(input)}`);
  }
});

test("splitRelPath splits on slashes and validates each part", () => {
  assert.deepEqual(splitRelPath(""), []);
  assert.deepEqual(splitRelPath("Projects/Plan.md"), ["Projects", "Plan.md"]);
  assert.throws(() => splitRelPath("Projects/../Secret.md"), /cannot start with a dot/);
  assert.throws(() => splitRelPath("Projects//Plan.md"), /Enter a name/);
});

test("isNotePath and requireNoteSegments only accept a named .md file", () => {
  assert.equal(isNotePath(["A", "B.md"]), true);
  assert.equal(isNotePath(["A"]), false);
  assert.equal(isNotePath([]), false);
  assert.deepEqual(requireNoteSegments("Projects/Plan.md"), ["Projects", "Plan.md"]);
  for (const bad of ["", "Projects", "Projects/", "Plan.txt", "Projects/.md"]) {
    assert.throws(() => requireNoteSegments(bad), /Not a note path|Enter a name|cannot start with a dot/, `input ${JSON.stringify(bad)}`);
  }
});

test("absoluteFor keeps every path inside the root", () => {
  const root = path.resolve("/srv/notes-root");
  assert.equal(absoluteFor(root, []), root);
  assert.equal(absoluteFor(root, ["A", "B.md"]), path.join(root, "A", "B.md"));
  assert.throws(() => absoluteFor(root, ["..", "outside.md"]), /outside the notes folder/);
  assert.throws(() => absoluteFor(root, ["..", "notes-root-evil", "x.md"]), /outside the notes folder/);
});

test("assertNoSymlinks refuses a link on the way and allows real folders", async () => {
  const base = await fs.mkdtemp(path.join(os.tmpdir(), "notes-paths-"));
  try {
    const root = path.join(base, "root");
    const outside = path.join(base, "outside");
    await fs.mkdir(path.join(root, "real"), { recursive: true });
    await fs.mkdir(outside, { recursive: true });
    await fs.symlink(outside, path.join(root, "link"));

    await assertNoSymlinks(root, path.join(root, "real", "missing.md"));
    await assertNoSymlinks(root, root);
    await assertNoSymlinks(root, path.join(root, "link", "x.md")).then(
      () => assert.fail("a symlink on the path must be refused"),
      (error: Error) => assert.match(error.message, /Symbolic links are not supported/),
    );
  } finally {
    await fs.rm(base, { recursive: true, force: true });
  }
});
