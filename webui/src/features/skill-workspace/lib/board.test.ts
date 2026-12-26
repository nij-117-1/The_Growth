/** Run from webui/: node -e "require('jiti')(process.cwd())('./src/features/skill-workspace/lib/board.test.ts')" */
import { test } from "node:test";
import assert from "node:assert/strict";
import { folderName, normalizeBoards } from "./board";

test("normalizeBoards keeps known boxes once and drops junk", () => {
  assert.deepEqual(normalizeBoards({ a: { hidden: ["notes", "notes", "x"], notesFolder: 3 }, b: null }), {
    a: { hidden: ["notes"] },
    b: { hidden: [] },
  });
  assert.deepEqual(normalizeBoards([]), {});
});

test("folderName cannot escape the notes folder or be hidden", () => {
  assert.equal(folderName("C/C++: basics?"), "C-C++- basics-");
  assert.equal(folderName("../.."), "-..");
  assert.equal(folderName("..."), "Skill");
});
