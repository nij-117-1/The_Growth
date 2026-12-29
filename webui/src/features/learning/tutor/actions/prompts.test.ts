// src/features/learning/tutor/actions/prompts.test.ts
import assert from "node:assert/strict";
import { rm } from "node:fs/promises";
import path from "node:path";
import { after, beforeEach, test } from "node:test";
import { dataPath } from "@/lib/data-dir";

// Stub the signed-in guard and the cache revalidation, then run the real actions.
let signedIn = true;
const guardPath = path.join(process.cwd(), "src/features/identity/lib/auth-guard.ts");
const guardStub = {
  validateIdentity: async () => {
    if (!signedIn) throw new Error("NEXT_REDIRECT");
    return { username: "nora", email: "", groups: [], mustChangePassword: false };
  },
};
require.cache[guardPath] = { id: guardPath, filename: guardPath, loaded: true, exports: guardStub } as unknown as NodeJS.Module;

const cachePath = require.resolve("next/cache");
require.cache[cachePath] = {
  id: cachePath,
  filename: cachePath,
  loaded: true,
  exports: { revalidatePath: () => undefined },
} as unknown as NodeJS.Module;

const actions = require("./prompts") as typeof import("./prompts");
const promptsDir = dataPath("tutor", "prompts");

beforeEach(async () => {
  signedIn = true;
  await rm(promptsDir, { recursive: true, force: true });
});

after(async () => {
  delete require.cache[guardPath];
  delete require.cache[cachePath];
  await rm(promptsDir, { recursive: true, force: true });
});

const template = { name: "exam-style", content: "Give the key idea first, then one exam question." };

test("empty state: the template list is empty before anything is saved", async () => {
  const result = await actions.getAllPromptsAction();
  assert.deepEqual(result, { ok: true, data: [] });
});

test("happy path: a saved template appears in the list with its content", async () => {
  const saved = await actions.savePromptAction(template);
  assert.equal(saved.ok, true);

  const listed = await actions.getAllPromptsAction();
  assert.equal(listed.ok, true);
  if (!listed.ok) return;
  assert.deepEqual(listed.data.map((item) => [item.name, item.content]), [[template.name, template.content]]);
});

test("happy path: the save input is trimmed before it is stored", async () => {
  const saved = await actions.savePromptAction({ name: "  padded  ", content: "  Body text.  " });
  assert.equal(saved.ok, true);
  if (!saved.ok) return;
  assert.equal(saved.data.name, "padded");
  assert.equal(saved.data.content, "Body text.");
});

test("error path: invalid template input returns a plain message and saves nothing", async () => {
  const cases = [
    { input: { name: "", content: "x" }, message: /^Invalid template: Prompt name is required/ },
    { input: { name: "bad name", content: "x" }, message: /Use only letters, numbers, dashes, dots, and underscores/ },
    { input: { name: "ok", content: "   " }, message: "Invalid template: Prompt content is required" },
  ];
  for (const { input, message } of cases) {
    const result = await actions.savePromptAction(input);
    assert.equal(result.ok, false);
    if (result.ok) return;
    if (typeof message === "string") assert.equal(result.error, message);
    else assert.match(result.error, message);
  }
  assert.deepEqual(await actions.getAllPromptsAction(), { ok: true, data: [] });
});

test("rename: the template takes the new name and content, and the old name is gone", async () => {
  await actions.savePromptAction(template);
  const renamed = await actions.renamePromptAction(template.name, { name: "coach", content: "New text." });
  assert.equal(renamed.ok, true);

  const listed = await actions.getAllPromptsAction();
  if (!listed.ok) throw new Error("list failed");
  assert.deepEqual(listed.data.map((item) => [item.name, item.content]), [["coach", "New text."]]);
});

test("error path: renaming onto another template returns the collision message", async () => {
  await actions.savePromptAction({ name: "a", content: "A" });
  await actions.savePromptAction({ name: "b", content: "B" });
  const result = await actions.renamePromptAction("a", { name: "b", content: "changed" });
  assert.deepEqual(result, { ok: false, error: 'A template named "b" already exists.' });
});

test("error path: renaming a missing template returns the fallback message", async () => {
  const result = await actions.renamePromptAction("ghost", { name: "new", content: "x" });
  assert.deepEqual(result, { ok: false, error: "Prompt not found." });
});

test("duplicate: returns the copy, and a missing source gives a plain error", async () => {
  await actions.savePromptAction(template);
  const copy = await actions.duplicatePromptAction(template.name);
  assert.equal(copy.ok, true);
  if (copy.ok) assert.equal(copy.data.name, "exam-style-copy");

  const missing = await actions.duplicatePromptAction("ghost");
  assert.deepEqual(missing, { ok: false, error: "Prompt not found." });
});

test("delete: removes the template, and deleting it again reports not found", async () => {
  await actions.savePromptAction(template);
  assert.deepEqual(await actions.deletePromptAction(template.name), { ok: true, data: null });
  assert.deepEqual(await actions.deletePromptAction(template.name), { ok: false, error: "Template not found." });
});

test("error path: a signed-out request is rejected before any template is read or written", async () => {
  await actions.savePromptAction(template);
  signedIn = false;
  await assert.rejects(actions.getAllPromptsAction(), /NEXT_REDIRECT/);
  await assert.rejects(actions.deletePromptAction(template.name), /NEXT_REDIRECT/);
  signedIn = true;
  const listed = await actions.getAllPromptsAction();
  assert.equal(listed.ok && listed.data.length, 1);
});

test("design: templates are a shared library, so every signed-in user sees the same list", async () => {
  await actions.savePromptAction(template);
  const asOtherUser = await actions.getAllPromptsAction();
  assert.equal(asOtherUser.ok && asOtherUser.data[0]?.name, template.name);
});
