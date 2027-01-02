/** The Tutor and Writer merges. Run with jiti, like the other tests. */
import assert from "node:assert/strict";
import { test } from "node:test";
import { WRITING_AGENTS } from "../prebuilt/agents/writing";
import { TEACH_MODES, tutor } from "../prebuilt/agents/learning/tutor";
import { isCardTool } from "./cards";
import { diagramOn, diagramToMarkdown, readDiagram } from "./diagram";
import { cleanSettings } from "./chat-extras";
import { isReplaced, REPLACED_AGENTS } from "./replaced-agents";
import { chatFields, formSubmission, initialValues, isBlank, missingFields } from "./start-form";

const writer = WRITING_AGENTS.find((agent) => agent.id === "builtin-writer")!;
const form = writer.form!;

test("merged agents point to an agent that is still listed", () => {
  for (const id of ["builtin-socratic", "builtin-bridge", "builtin-reading-companion", "builtin-social-posts", "builtin-creative-assets"]) {
    assert.ok(isReplaced(id), id);
    assert.ok(!isReplaced(REPLACED_AGENTS[id].id), id);
  }
});

test("the writer's form keys are all different", () => {
  assert.equal(new Set(form.map((field) => field.key)).size, form.length);
});

test("each writer mode asks only for its own fields", () => {
  const start = initialValues(form);
  assert.equal(start.mode, "Write or edit");
  assert.ok(isBlank(form, start));
  assert.deepEqual(missingFields(form, start), []);
  assert.deepEqual(missingFields(form, { ...start, mode: "Social posts" }).map((field) => field.key), ["post"]);
  assert.deepEqual(missingFields(form, { ...start, mode: "Names and slogans" }).map((field) => field.key), ["ideaTopic"]);
});

test("answers left over from another mode are not sent", () => {
  const sent = formSubmission(form, { ...initialValues(form), mode: "Social posts", post: "We launched", text: "old draft", voice: "Plain" });
  assert.match(sent.message, /We launched/);
  assert.doesNotMatch(sent.message, /old draft/);
  assert.deepEqual(sent.settings, { mode: "Social posts", voice: "Plain" });
});

test("the modes are dropdowns in chat settings, and are saved", () => {
  const writerMode = chatFields(writer.settings, form)!.find((field) => field.key === "mode");
  assert.equal(writerMode?.options?.length, 3);
  const fields = chatFields(tutor.settings, undefined)!;
  assert.deepEqual(fields[0].options, TEACH_MODES);
  assert.equal(cleanSettings(fields, { mode: TEACH_MODES[1] }).mode, TEACH_MODES[1]);
});

test("a diagram reads its data, exports as Mermaid, and is not a card", () => {
  const diagram = readDiagram("show_diagram", { title: "Flow", code: "flowchart TD\n  A --> B" })!;
  assert.match(diagramToMarkdown(diagram), /```mermaid\nflowchart TD/);
  assert.equal(readDiagram("show_diagram", { title: "Flow" }), null);
  assert.ok(!isCardTool("show_diagram"));
  assert.ok(diagramOn({}, true) && !diagramOn({ diagram: false }, true) && diagramOn({ diagram: true }, false));
});
