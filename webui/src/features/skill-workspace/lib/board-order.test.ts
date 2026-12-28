/**
 * Run from webui/:
 * node -e "require('jiti')(process.cwd(),{alias:{'@':process.cwd()+'/src'}})('./src/features/skill-workspace/lib/board-order.test.ts')"
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { Bot } from "lucide-react";
import { boardOrder, type CatalogEntry } from "./catalog";

const entry = (key: string, title: string): CatalogEntry => ({ key, title, description: "", href: key, label: "Test", icon: Bot });

test("the board keeps catalogue order whatever order the items were saved in", () => {
  const catalogue = [entry("app:/a", "Alpha"), entry("app:/b", "Beta"), entry("app:/c", "Gamma")];
  const saved = [entry("app:/c", "Gamma"), entry("app:/a", "Alpha")];
  assert.deepEqual(boardOrder(saved, catalogue).map((card) => card.key), ["app:/a", "app:/c"]);
});

test("agents that are not in the catalogue come after the apps, by name", () => {
  const catalogue = [entry("app:/a", "Alpha")];
  const cards = [entry("agent:z", "Zed"), entry("agent:m", "Mia"), entry("app:/a", "Alpha")];
  assert.deepEqual(boardOrder(cards, catalogue).map((card) => card.title), ["Alpha", "Mia", "Zed"]);
});

test("sorting does not change the list it was given", () => {
  const cards = [entry("agent:z", "Zed"), entry("agent:m", "Mia")];
  boardOrder(cards, []);
  assert.deepEqual(cards.map((card) => card.title), ["Zed", "Mia"]);
});
