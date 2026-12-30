// Tests for the menu hub search and recent-app logic. Run from webui/ with:
// node -e "require('jiti')(process.cwd())('./src/features/menu-hubs/lib/hub-items.test.ts')"
import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  countLabel,
  matchesHubItem,
  parseRecent,
  queryWords,
  recentItems,
  rememberRecent,
} from "./hub-items";

const salary = { title: "Negotiation Practice", description: "Rehearse a money conversation", keywords: "salary raise" };

describe("queryWords", () => {
  it("lower-cases and splits on any whitespace, dropping empties", () => {
    assert.deepEqual(queryWords("  Quiz   Me "), ["quiz", "me"]);
    assert.deepEqual(queryWords("   "), []);
  });
});

describe("matchesHubItem", () => {
  it("matches every word across title, description, group and keywords", () => {
    assert.equal(matchesHubItem(salary, "Communicate", ["salary"]), true);
    assert.equal(matchesHubItem(salary, "Communicate", ["money", "rehearse"]), true);
    assert.equal(matchesHubItem(salary, "Communicate", ["communicate"]), true);
  });

  it("requires all words, so an extra unknown word rejects the item", () => {
    assert.equal(matchesHubItem(salary, "Communicate", ["salary", "zzqxv"]), false);
  });

  it("accepts everything for an empty query and tolerates a missing keyword list", () => {
    assert.equal(matchesHubItem({ title: "Charts", description: "Plot numbers" }, "General", []), true);
    assert.equal(matchesHubItem({ title: "Charts", description: "Plot numbers" }, "General", ["plot"]), true);
  });
});

describe("countLabel", () => {
  it("uses the singular only for one", () => {
    assert.equal(countLabel(1, "app"), "1 app");
    assert.equal(countLabel(0, "app"), "0 apps");
    assert.equal(countLabel(32, "app"), "32 apps");
    assert.equal(countLabel(3, "tool"), "3 tools");
  });

  it("takes an irregular plural when given one", () => {
    assert.equal(countLabel(2, "activity", "activities"), "2 activities");
  });
});

describe("parseRecent", () => {
  it("reads a JSON array of app paths", () => {
    assert.deepEqual(parseRecent(JSON.stringify(["/practice/a", "/tools/b"])), ["/practice/a", "/tools/b"]);
  });

  it("ignores storage that is not a list, or is not JSON", () => {
    assert.deepEqual(parseRecent(""), []);
    assert.deepEqual(parseRecent("not json"), []);
    assert.deepEqual(parseRecent(JSON.stringify({ href: "/x" })), []);
  });

  it("drops non-path entries and keeps at most three", () => {
    const raw = JSON.stringify(["/a", 7, "javascript:alert(1)", "/b", "/c", "/d"]);
    assert.deepEqual(parseRecent(raw), ["/a", "/b", "/c"]);
  });
});

describe("rememberRecent", () => {
  it("puts the newest app first and removes its older copy", () => {
    const raw = JSON.stringify(["/a", "/b"]);
    assert.deepEqual(rememberRecent(raw, "/b"), ["/b", "/a"]);
  });

  it("keeps only the three newest", () => {
    const raw = JSON.stringify(["/a", "/b", "/c"]);
    assert.deepEqual(rememberRecent(raw, "/d"), ["/d", "/a", "/b"]);
  });

  it("starts a list from empty storage", () => {
    assert.deepEqual(rememberRecent("", "/a"), ["/a"]);
  });
});

describe("recentItems", () => {
  const items = [
    { href: "/a", title: "A" },
    { href: "/b", title: "B" },
  ];

  it("returns this hub's apps in the recent order and skips apps from other hubs", () => {
    assert.deepEqual(recentItems(items, ["/b", "/elsewhere", "/a"]).map((item) => item.title), ["B", "A"]);
  });

  it("returns nothing when no recent app belongs to this hub", () => {
    assert.deepEqual(recentItems(items, ["/x"]), []);
  });
});
