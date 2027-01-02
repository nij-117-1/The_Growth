/** A user's changes to a ready-made agent, and the chat's place. Run with jiti. */
import assert from "node:assert/strict";
import { test } from "node:test";
import { z } from "zod";
import { cleanEdits, toolNote } from "./agent-edits";
import { CARD_TOOLS } from "./cards";
import { parseCardDefinition } from "./custom-cards";
import { editedAgent, mixesWebAndPrivate, toolCatalog, webToolNames } from "./agent-tools";
import { placeInstructions, readPlace } from "./chat-place";
import { findPrebuilt } from "../prebuilt/registry";
import { memoryId } from "./skill-scope";
import { agentForm, chatFields, cleanAgentForm } from "./start-form";

const tutor = findPrebuilt("builtin-explainer")!;
const context = { username: "someone" };
const own = Object.keys(tutor.tools!(context));

test("only real changes are kept", () => {
  assert.deepEqual(cleanEdits({ name: tutor.name, canvas: true, starters: tutor.starters, off: ["nope"], added: ["show_quiz"] }, tutor, own), {});
  assert.deepEqual(cleanEdits({ name: " Coach ", canvas: false, off: ["show_quiz"] }, tutor, own), { name: "Coach", canvas: false, off: ["show_quiz"] });
});

test("tools are switched off and added, and the prompt says so", () => {
  const edits = cleanEdits({ off: ["show_quiz"], added: ["show_posts", "gone_tool"] }, tutor, own);
  const tools = Object.keys(editedAgent(tutor, edits).tools!(context));
  assert.ok(!tools.includes("show_quiz"));
  assert.ok(tools.includes("show_posts"));
  assert.ok(!tools.includes("gone_tool"));
  assert.match(toolNote(edits), /switched these tools off.*show_quiz/);
  assert.equal(toolNote({ name: "x" }), "");
});

test("web tools and the user's own data never share an agent", () => {
  const web = webToolNames(context.username);
  assert.ok(mixesWebAndPrivate(["web_search", "reading_search"], web));
  assert.ok(!mixesWebAndPrivate(["web_search", "show_table"], web));
  assert.ok(Object.hasOwn(toolCatalog(context.username), "show_ideas"));
});

test("no shipped agent breaks that rule", () => {
  const web = webToolNames(context.username);
  assert.ok(!mixesWebAndPrivate(own, web));
});

test("a subskill is the topic, and the skill only background", () => {
  assert.deepEqual(readPlace({ place: { skillId: "s" } }), { skillId: "s", subskillId: null });
  assert.equal(readPlace({}), undefined);
  assert.match(placeInstructions("Python", { name: "Decorators", level: "hard" }), /topic is "Decorators"[\s\S]*background only[\s\S]*hard/);
});

test("only valid card schemas of one's own are kept", () => {
  const card = { name: "score", description: "Show a score.", parameters: { type: "object", properties: { title: { type: "string" } } } };
  const edits = cleanEdits({ custom: [card, card, { name: "Bad Name" }], diagram: false }, tutor, own);
  assert.deepEqual(edits.custom?.map((item) => item.name), ["score"]);
  assert.equal(edits.diagram, false);
});

test("every built-in card can be copied as a card of one's own", () => {
  for (const [name, card] of Object.entries(CARD_TOOLS)) {
    const parameters: Record<string, unknown> = z.toJSONSchema(card.schema);
    delete parameters.$schema;
    const parsed = parseCardDefinition(JSON.stringify({ name: `my_${name.replace(/^show_/, "")}`, description: card.description, parameters }, null, 2));
    assert.equal(typeof parsed, "object", `${name}: ${String(parsed)}`);
  }
});

test("follow-up buttons can be changed and hidden", () => {
  const edits = cleanEdits({ followUps: [{ label: "Again", message: "" }, { label: "", message: "" }] }, tutor, own);
  assert.deepEqual(edits.followUps, [{ label: "Again", message: "Again" }]);
  assert.deepEqual(editedAgent(tutor, edits).followUps, edits.followUps);
  assert.equal(editedAgent(tutor, { followUpsOff: true }).followUps, undefined);
  assert.equal(editedAgent(tutor, { followUps: [] }).followUps, undefined);
  assert.deepEqual(cleanEdits({ followUps: tutor.followUps, followUpsOff: false }, tutor, own), {});
});

test("memory is per skill unless shared across them", () => {
  assert.equal(memoryId("builtin-explainer", "s2", "s1"), "builtin-explainer@s2");
  assert.equal(memoryId("builtin-explainer", "s2", "s1", true), "builtin-explainer");
});

test("the chat form is the chat settings until it is edited", () => {
  const form = agentForm(tutor);
  assert.deepEqual(form.map((field) => field.key), tutor.settings!.map((field) => field.key));
  assert.ok(form.every((field) => field.keep));
  assert.deepEqual(cleanEdits({ form }, tutor, own), {});
  const edited = editedAgent(tutor, cleanEdits({ form: form.slice(0, 1) }, tutor, own));
  assert.equal(edited.settings, undefined);
  assert.deepEqual(chatFields(edited.settings, edited.form)!.map((field) => field.key), ["mode"]);
  assert.equal(editedAgent(tutor, cleanEdits({ form: [] }, tutor, own)).form!.length, 0);
});

test("the longest form keeps every field and its rules", () => {
  const writer = findPrebuilt("builtin-writer")!;
  const form = cleanAgentForm(agentForm(writer));
  assert.equal(form.length, agentForm(writer).length);
  assert.deepEqual(form.filter((field) => field.when).map((field) => field.key), agentForm(writer).filter((field) => field.when).map((field) => field.key));
  assert.deepEqual(cleanEdits({ form }, writer, []), {});
});
