// src/features/learning/tutor/lib/prompt-db.test.ts
import assert from "node:assert/strict";
import { readFile, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import { after, beforeEach, test } from "node:test";
import { dataPath } from "@/lib/data-dir";
import {
  deletePromptFromStore,
  duplicatePromptInStore,
  listPromptFiles,
  renamePromptInStore,
  savePromptToStore,
} from "./prompt-db";

// DATA_DIR is set to a disposable folder by the test runner. Start each test with an empty template folder.
const promptsDir = dataPath("tutor", "prompts");

beforeEach(async () => {
  await rm(promptsDir, { recursive: true, force: true });
});

after(async () => {
  await rm(promptsDir, { recursive: true, force: true });
});

test("empty state: listing with no template folder returns an empty list", async () => {
  assert.deepEqual(await listPromptFiles(), []);
});

test("happy path: a saved template is written to disk and listed", async () => {
  const saved = await savePromptToStore("plain-language", "Explain in short sentences.");
  assert.equal(saved.name, "plain-language");
  assert.equal(saved.content, "Explain in short sentences.");
  assert.ok(saved.created_at && saved.updated_at);

  const onDisk = JSON.parse(await readFile(path.join(promptsDir, "plain-language.json"), "utf8"));
  assert.equal(onDisk.content, "Explain in short sentences.");

  const listed = await listPromptFiles();
  assert.deepEqual(listed.map((item) => item.name), ["plain-language"]);
});

test("happy path: saving an existing name keeps its created_at and replaces the content", async () => {
  const first = await savePromptToStore("exam", "First version.");
  const second = await savePromptToStore("exam", "Second version.");
  assert.equal(second.created_at, first.created_at);
  assert.equal(second.content, "Second version.");
  assert.equal((await listPromptFiles()).length, 1);
});

test("boundary: names with letters, digits, dots, dashes and underscores are accepted", async () => {
  for (const name of ["a", "Tutor_v2.1", "exam-coach"]) {
    const saved = await savePromptToStore(name, "Content");
    assert.equal(saved.name, name);
  }
  assert.equal((await listPromptFiles()).length, 3);
});

test("error path: unsafe names are refused and nothing is written", async () => {
  const unsafe = ["", "../escape", "a/b", "with space", "semi;colon"];
  for (const name of unsafe) {
    await assert.rejects(savePromptToStore(name, "x"), /Invalid prompt name/, `name ${JSON.stringify(name)}`);
  }
  assert.deepEqual(await listPromptFiles(), []);
});

test("list: results are sorted by name, and non-JSON or unreadable files are skipped", async () => {
  await savePromptToStore("zeta", "Z");
  await savePromptToStore("alpha", "A");
  await writeFile(path.join(promptsDir, "notes.txt"), "not a template");
  await writeFile(path.join(promptsDir, "broken.json"), "{ not json");
  await writeFile(path.join(promptsDir, "missing-content.json"), JSON.stringify({ name: "missing-content" }));

  const listed = await listPromptFiles();
  assert.deepEqual(listed.map((item) => item.name), ["alpha", "zeta"]);
});

test("rename: the template moves to the new name and the old file is removed", async () => {
  const original = await savePromptToStore("old-name", "Keep this.");
  const renamed = await renamePromptInStore("old-name", "new-name", "Updated text.");
  assert.equal(renamed.name, "new-name");
  assert.equal(renamed.content, "Updated text.");
  assert.equal(renamed.created_at, original.created_at);

  assert.deepEqual((await listPromptFiles()).map((item) => item.name), ["new-name"]);
});

test("rename: keeping the same name only updates the content", async () => {
  await savePromptToStore("same", "Before.");
  const renamed = await renamePromptInStore("same", "same", "After.");
  assert.equal(renamed.content, "After.");
  assert.deepEqual((await listPromptFiles()).map((item) => item.name), ["same"]);
});

test("error path: renaming onto another existing template is refused and both are kept", async () => {
  await savePromptToStore("first", "One");
  await savePromptToStore("second", "Two");
  await assert.rejects(renamePromptInStore("first", "second", "Changed"), /already exists/);
  const listed = await listPromptFiles();
  assert.deepEqual(listed.map((item) => [item.name, item.content]), [
    ["first", "One"],
    ["second", "Two"],
  ]);
});

test("error path: renaming a template that does not exist throws", async () => {
  await assert.rejects(renamePromptInStore("ghost", "new", "x"), /Prompt not found/);
});

test("error path: renaming to an unsafe name is refused", async () => {
  await savePromptToStore("ok", "x");
  await assert.rejects(renamePromptInStore("ok", "bad/name", "x"), /Invalid prompt name/);
  assert.deepEqual((await listPromptFiles()).map((item) => item.name), ["ok"]);
});

test("duplicate: the copy gets a -copy name and the original is unchanged", async () => {
  await savePromptToStore("base", "Shared text.");
  const copy = await duplicatePromptInStore("base");
  assert.equal(copy.name, "base-copy");
  assert.equal(copy.content, "Shared text.");
  assert.deepEqual((await listPromptFiles()).map((item) => item.name), ["base", "base-copy"]);
});

test("boundary: duplicating again picks the next free -copy-N name", async () => {
  await savePromptToStore("base", "Text.");
  assert.equal((await duplicatePromptInStore("base")).name, "base-copy");
  assert.equal((await duplicatePromptInStore("base")).name, "base-copy-2");
  assert.equal((await duplicatePromptInStore("base")).name, "base-copy-3");
});

test("boundary: a long name is shortened so the copy name stays valid", async () => {
  const longName = "a".repeat(200);
  await savePromptToStore(longName, "Text.");
  const copy = await duplicatePromptInStore(longName);
  assert.equal(copy.name.length <= 200 + 5, true);
  assert.ok(copy.name.endsWith("-copy"));
});

test("error path: duplicating a missing template throws", async () => {
  await assert.rejects(duplicatePromptInStore("ghost"), /Prompt not found/);
});

test("delete: removes a template and reports true, then false when it is already gone", async () => {
  await savePromptToStore("temp", "Bye.");
  assert.equal(await deletePromptFromStore("temp"), true);
  assert.equal(await deletePromptFromStore("temp"), false);
  assert.deepEqual(await listPromptFiles(), []);
});

test("error path: deleting with an unsafe name returns false and touches nothing", async () => {
  await savePromptToStore("keep", "Stay.");
  assert.equal(await deletePromptFromStore("../keep"), false);
  assert.equal(await deletePromptFromStore(""), false);
  assert.deepEqual((await listPromptFiles()).map((item) => item.name), ["keep"]);
});
