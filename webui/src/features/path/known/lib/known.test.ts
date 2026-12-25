import test from "node:test";
import assert from "node:assert/strict";
import { EntryInputSchema, type Entry } from "../types";
import { entriesForAi, escapeLine, nextIdea, normalizeKnownDoc, toProfileMarkdown } from "./known";
import { LADDERS } from "./ladders";

const input = { type: "talk", title: " Case talk ", date: "2026-03-05", link: "", note: "", ideaId: "" } as const;
const entry: Entry = { ...input, title: "Case talk", id: "e1", pathId: "p1", createdAt: "x" };

test("only http(s) links and real dates are accepted", () => {
  assert.equal(EntryInputSchema.parse(input).title, "Case talk");
  assert.equal(EntryInputSchema.parse({ ...input, link: "https://a.org/x>y" }).link, "https://a.org/x%3Ey");
  for (const link of ["javascript:alert(1)", "data:text/html,x", "a.org", "//a.org"]) {
    assert.equal(EntryInputSchema.safeParse({ ...input, link }).success, false, link);
  }
  assert.equal(EntryInputSchema.safeParse({ ...input, date: "2026-02-30" }).success, false);
  assert.equal(EntryInputSchema.safeParse({ ...input, title: "  " }).success, false);
});

test("bad stored records are dropped", () => {
  const doc = normalizeKnownDoc({ entries: [entry, { id: "bad" }], profiles: "no" });
  assert.equal(doc.entries.length, 1);
  assert.deepEqual(doc.profiles, []);
});

test("the next idea is the smallest one not done", () => {
  const [first, second] = LADDERS.medicine;
  assert.equal(nextIdea(LADDERS.medicine, [])?.id, first.id);
  assert.equal(nextIdea(LADDERS.medicine, [{ ...entry, ideaId: first.id }])?.id, second.id);
});

test("typed text cannot add headings, links or images to the profile", () => {
  assert.equal(escapeLine("# x\n![a](u)"), "\\# x \\!\\[a\\](u)");
  assert.equal(escapeLine("1. one"), "1\\. one");
  const markdown = toProfileMarkdown({ name: "", about: "## hi", field: "Chef", entries: [{ ...entry, link: "https://a.org/" }] });
  assert.match(markdown, /^# My profile\n\nChef\n\n## About me\n\n\\#\\# hi/);
  assert.match(markdown, /- \*\*Case talk\*\* \(5 Mar 2026\) <https:\/\/a\.org\/>/);
});

test("the AI text has no links", () => {
  assert.doesNotMatch(entriesForAi([{ ...entry, link: "https://a.org/", note: "n" }]), /a\.org/);
});
