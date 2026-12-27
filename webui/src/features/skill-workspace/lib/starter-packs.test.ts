import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { test } from "node:test";
import { pages } from "../../pages/data/pages";
import { buildAgents, buildApps, withReplacements } from "./catalog";
import { STARTER_PACKS, suggestPack } from "./starter-packs";

// Read from the source: the registry itself only loads on the server. Run from webui/.
const folder = "src/features/agent-builder/prebuilt/agents";
const agentIds = readdirSync(folder, { recursive: true, encoding: "utf8" })
  .filter((file) => file.endsWith(".ts"))
  .flatMap((file) => [...readFileSync(path.join(folder, file), "utf8").matchAll(/id: "(builtin-[a-z-]+)"/g)].map((match) => match[1]));
const agents = buildAgents(agentIds.map((id) => ({ id, name: id, description: "", source: "Built in" })));
const offered = new Set(withReplacements(buildApps(pages), agents).apps.map((app) => app.href));

test("packs only hold apps and agents that exist", () => {
  for (const pack of STARTER_PACKS) {
    assert.deepEqual(pack.apps.filter((href) => !offered.has(href)), [], pack.id);
    assert.deepEqual(pack.agents.filter((id) => !agentIds.includes(id)), [], pack.id);
  }
});

test("the suggested pack follows the name, then the kind", () => {
  assert.equal(suggestPack({ name: "Spanish", kind: "knowledge" }).id, "language");
  assert.equal(suggestPack({ name: "Python", kind: "knowledge" }).id, "coding");
  assert.equal(suggestPack({ name: "Thai boxing", kind: "physical" }).id, "physical");
  assert.equal(suggestPack({ name: "History", kind: "knowledge" }).id, "knowledge");
  assert.equal(suggestPack({ name: "Pottery", kind: "creative" }).id, "creative");
});
