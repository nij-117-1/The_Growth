// Run: node --test scripts/backup-data.test.mjs
// Uses made-up data in a temp folder outside the project.
import assert from "node:assert/strict";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { test } from "node:test";
import { backup, PROJECT_ROOT, resolveSources, restore, verify } from "./backup-data.mjs";

async function makeWorkspace() {
  const base = await fs.mkdtemp(path.join(os.tmpdir(), "growth-backup-test-"));
  const dataDir = path.join(base, "data");
  await fs.mkdir(path.join(dataDir, "user-data", "alice"), { recursive: true });
  await fs.writeFile(path.join(dataDir, "users.json"), '{"users":[{"name":"demo"}]}');
  await fs.writeFile(path.join(dataDir, "user-data", "alice", "tasks.json"), "[1,2,3]");
  await fs.writeFile(path.join(dataDir, "mastra.db"), Buffer.from([0, 1, 2, 255]));
  await fs.writeFile(path.join(dataDir, ".env"), "SECRET=1");
  return { base, dataDir, dest: path.join(base, "backups"), restoreDir: path.join(base, "restored") };
}

async function listTree(root) {
  const out = {};
  async function visit(dir) {
    for (const e of await fs.readdir(dir, { withFileTypes: true })) {
      const full = path.join(dir, e.name);
      if (e.isDirectory()) await visit(full);
      else out[path.relative(root, full)] = await fs.readFile(full, "base64");
    }
  }
  await visit(root);
  return out;
}

test("backup copies everything, then restore matches the original", async () => {
  const w = await makeWorkspace();
  const sources = { dataDir: w.dataDir, extras: [] };
  const r = await backup({ sources, destRoot: w.dest, now: new Date(2027, 0, 1, 10, 0, 0) });

  assert.equal(r.count, 3); // .env is skipped
  assert.deepEqual(r.skipped, [".env"]);
  assert.match(path.basename(r.dest), /^growth-data-20270101-100000$/);
  assert.deepEqual((await verify(r.dest)), { ok: true, problems: [], count: 3 });

  const back = await restore({ backupDir: r.dest, target: w.restoreDir });
  assert.equal(back.count, 3);
  const original = await listTree(w.dataDir);
  delete original[".env"];
  const restored = await listTree(path.join(w.restoreDir, "data"));
  assert.deepEqual(restored, original);
});

test("a second backup with the same time is refused, older backup untouched", async () => {
  const w = await makeWorkspace();
  const sources = { dataDir: w.dataDir, extras: [] };
  const now = new Date(2027, 0, 1, 10, 0, 0);
  const first = await backup({ sources, destRoot: w.dest, now });
  await assert.rejects(backup({ sources, destRoot: w.dest, now }), /EEXIST/);
  assert.deepEqual(await verify(first.dest), { ok: true, problems: [], count: 3 });
});

test("refuses a backup folder inside the project", async () => {
  const w = await makeWorkspace();
  const inside = path.join(PROJECT_ROOT, "tmp-should-not-exist");
  await assert.rejects(
    backup({ sources: { dataDir: w.dataDir, extras: [] }, destRoot: inside }),
    /inside the project/,
  );
});

test("refuses to restore into a folder that has files", async () => {
  const w = await makeWorkspace();
  const r = await backup({ sources: { dataDir: w.dataDir, extras: [] }, destRoot: w.dest });
  await fs.mkdir(w.restoreDir);
  await fs.writeFile(path.join(w.restoreDir, "keep.txt"), "live");
  await assert.rejects(restore({ backupDir: r.dest, target: w.restoreDir }), /not empty/);
  assert.equal(await fs.readFile(path.join(w.restoreDir, "keep.txt"), "utf8"), "live");
});

test("verify finds a changed file and a file not in the manifest", async () => {
  const w = await makeWorkspace();
  const r = await backup({ sources: { dataDir: w.dataDir, extras: [] }, destRoot: w.dest });
  await fs.writeFile(path.join(r.dest, "data", "users.json"), "changed");
  await fs.writeFile(path.join(r.dest, "data", "stray.txt"), "x");
  const v = await verify(r.dest);
  assert.equal(v.ok, false);
  assert.ok(v.problems.includes("checksum differs: data/users.json"));
  assert.ok(v.problems.includes("not in manifest: data/stray.txt"));
});

test("restore refuses a backup that fails verification", async () => {
  const w = await makeWorkspace();
  const r = await backup({ sources: { dataDir: w.dataDir, extras: [] }, destRoot: w.dest });
  await fs.writeFile(path.join(r.dest, "data", "mastra.db"), "corrupt");
  await assert.rejects(restore({ backupDir: r.dest, target: w.restoreDir }), /failed verification/);
});

test("a data location outside DATA_DIR is copied too", async () => {
  const w = await makeWorkspace();
  const outside = path.join(w.base, "elsewhere", "users.json");
  await fs.mkdir(path.dirname(outside), { recursive: true });
  await fs.writeFile(outside, '{"users":[]}');
  const env = { DATA_DIR: w.dataDir, USERS_JSON_PATH: outside };
  const sources = resolveSources(env, PROJECT_ROOT);
  assert.deepEqual(sources.extras, [outside]);
  const r = await backup({ sources, destRoot: w.dest });
  assert.equal(r.count, 4);
  assert.deepEqual(await verify(r.dest), { ok: true, problems: [], count: 4 });
});

test("a location inside DATA_DIR is not copied twice", () => {
  const sources = resolveSources({ DATA_DIR: "/srv/data", USERS_JSON_PATH: "/srv/data/users.json" }, "/srv/app");
  assert.deepEqual(sources.extras, []);
  assert.equal(sources.dataDir, "/srv/data");
});
