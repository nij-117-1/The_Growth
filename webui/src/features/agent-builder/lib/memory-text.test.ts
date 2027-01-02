import assert from "node:assert/strict";
import { test } from "node:test";
import {
  abilitiesFor,
  appendText,
  applyEdits,
  contentProblem,
  fileLabel,
  findSameTopic,
  isSharedKey,
  sharedFiles,
  subjectFileKey,
  formatDashboard,
  isMemoryPath,
  lineDiff,
  normalizeDashboard,
  parseDashboard,
  searchSections,
  type DashboardItem,
} from "./memory-text";

test("only the index and topic files are memory paths", () => {
  assert.ok(isMemoryPath("MEMORY.md"));
  assert.ok(isMemoryPath("topics/graphs.md"));
  for (const bad of ["../profile.md", "topics/../x.md", "topics/a/b.md", "profile.md", "/etc/passwd", "topics/.md"]) {
    assert.equal(isMemoryPath(bad), false, bad);
  }
});

test("edits apply together or not at all", () => {
  const text = "- DFS: weak\n- Next: BFS\n";
  assert.equal(applyEdits(text, [{ old: "weak", new: "good" }, { old: "BFS", new: "Dijkstra" }]), "- DFS: good\n- Next: Dijkstra\n");
  assert.throws(() => applyEdits(text, [{ old: "weak", new: "good" }, { old: "missing", new: "x" }]), /not in the file/);
  assert.throws(() => applyEdits(text, [{ old: "- ", new: "* " }]), /more than once/);
  assert.throws(() => applyEdits(text, [{ old: "", new: "x" }]), /no text/);
  assert.equal(applyEdits("a $& b", [{ old: "$&", new: "$1" }]), "a $1 b");
});

test("append and limits", () => {
  assert.equal(appendText("", "one"), "one\n");
  assert.equal(appendText("one\n\n", "two"), "one\ntwo\n");
  assert.equal(contentProblem("profile.md", "a\n".repeat(100)), null);
  assert.ok(contentProblem("profile.md", "a\n".repeat(101)));
  assert.ok(contentProblem("agents/x/MEMORY.md", "a\n".repeat(201)));
});

test("search returns the matching section", () => {
  const files = [{ path: "topics/a.md", content: "## Graphs\nDijkstra is weak\n## Food\nlikes rice" }];
  const [hit, ...rest] = searchSections(files, "dijkstra");
  assert.equal(rest.length, 0);
  assert.match(hit.text, /^## Graphs/);
});

test("dashboard round trip keeps status and cleans separators", () => {
  const items: DashboardItem[] = [
    { id: "d1", title: "Graphs | BFS\nDFS", from: "Tutor", date: "2026-12-25", note: "", outcome: "", status: "open" },
    { id: "d2", title: "OSI", from: "You", date: "2026-12-24", note: "n", outcome: "added as task", status: "done" },
  ];
  const parsed = parseDashboard(formatDashboard(items));
  assert.deepEqual(parsed, [{ ...items[0], title: "Graphs BFS DFS" }, items[1]]);
  assert.equal(findSameTopic(parsed, " osi ")?.id, "d2");
});

test("abilities: built-in, saved and personal agents", () => {
  const builtIn = { owner: "u", memoryEnabled: false };
  assert.deepEqual(abilitiesFor(builtIn).on, { memory: false, profile: true, dashboard: true });
  assert.equal(abilitiesFor(builtIn, { memory: true }).on.memory, true);
  const saved = { memoryEnabled: true };
  assert.deepEqual(abilitiesFor(saved, { dashboard: true }).on, { memory: true, profile: false, dashboard: false });
  const personal = { ...builtIn, personal: {} };
  assert.deepEqual(abilitiesFor(personal).allowed, { memory: false, profile: false, dashboard: false });
  assert.deepEqual(abilitiesFor({ ...personal, memoryEnabled: true }).on, { memory: true, profile: false, dashboard: false });
});

test("an edited dashboard gets ids and dates, and unreadable lines are refused", () => {
  let n = 0;
  const out = normalizeDashboard("## Open\n- Graphs\n- [new] Trees | Tutor\n## Done\n- [d1] OSI", "2026-12-25", () => `n${++n}`);
  assert.deepEqual(parseDashboard(out).map((i) => [i.id, i.title, i.from, i.status]), [
    ["n1", "Graphs", "You", "open"],
    ["n2", "Trees", "Tutor", "open"],
    ["d1", "OSI", "You", "done"],
  ]);
  assert.equal(normalizeDashboard(out, "2027-01-01", () => "x"), out);
  assert.throws(() => normalizeDashboard("## Open\nbuy milk", "2026-12-25", () => "x"), /Line 2/);
});

test("line diff marks removed and added lines in place", () => {
  assert.deepEqual(lineDiff("a\nb\nc\n", "a\nB\nc\nd\n").map((l) => `${l.type}:${l.text}`), ["same:a", "remove:b", "add:B", "same:c", "add:d"]);
  assert.deepEqual(lineDiff("", "x"), [{ type: "add", text: "x" }]);
});

test("subject.md is a shared file per skill, with its own line limit", () => {
  const key = subjectFileKey("python-1");
  assert.equal(key, "skills/python-1/subject.md");
  assert.ok(isSharedKey(key));
  assert.equal(isSharedKey("skills/../subject.md"), false);
  assert.equal(isSharedKey("skills/a/other.md"), false);
  assert.match(contentProblem(key, "- x\n".repeat(101)) ?? "", /100 lines/);
  assert.equal(fileLabel(key), "subject.md");
  assert.equal(fileLabel("agents/a/skills/b/topics/c.md"), "topics/c.md");
});

test("an agent's shared files follow its switches", () => {
  const on = { memory: true, profile: true, dashboard: false };
  assert.deepEqual(sharedFiles(on, "py"), ["profile.md", "skills/py/subject.md"]);
  assert.deepEqual(sharedFiles(on, null), ["profile.md"]);
  assert.deepEqual(sharedFiles({ memory: false, profile: false, dashboard: true }, "py"), ["notes.md", "dashboard.md"]);
});
