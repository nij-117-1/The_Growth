#!/usr/bin/env node
// Backup, verify and restore for the webui data folder (S00).
// Plain Node, no dependencies. Never reads .env files and never writes into the project.
//
// Usage (stop the app first: mastra.db is a live database):
//   DATA_DIR=/path/to/data node scripts/backup-data.mjs backup --to /path/outside/project
//   node scripts/backup-data.mjs verify <backup-folder>
//   node scripts/backup-data.mjs restore <backup-folder> --to <new-empty-folder>

import { createHash } from "node:crypto";
import { createReadStream } from "node:fs";
import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

export const PROJECT_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const MANIFEST = "manifest.json";
// Env vars that can point outside DATA_DIR (see .env.example).
const EXTRA_VARS = ["USERS_JSON_PATH", "AI_SETTINGS_JSON_PATH", "USER_DATA_DIR", "RSS_FEEDS_JSON_PATH"];

export function isInside(child, parent) {
  const rel = path.relative(parent, child);
  return rel === "" || (!rel.startsWith("..") && !path.isAbsolute(rel));
}

/** Where the live data is. Same rule as src/lib/data-dir.ts. */
export function resolveSources(env = process.env, cwd = PROJECT_ROOT) {
  const dataDir = path.resolve(cwd, env.DATA_DIR?.trim() || "data");
  const extras = EXTRA_VARS.map((name) => env[name]?.trim())
    .filter(Boolean)
    .map((p) => path.resolve(cwd, p))
    .filter((p) => !isInside(p, dataDir));
  return { dataDir, extras: [...new Set(extras)] };
}

export function stamp(date = new Date()) {
  const p = (n) => String(n).padStart(2, "0");
  return `${date.getFullYear()}${p(date.getMonth() + 1)}${p(date.getDate())}-${p(date.getHours())}${p(date.getMinutes())}${p(date.getSeconds())}`;
}

function isEnvFile(name) {
  return name === ".env" || name.startsWith(".env.");
}

/** All files under a folder, as relative paths. Refuses symlinks. Skips .env files (reported). */
async function walk(root, skipped) {
  const out = [];
  async function visit(dir) {
    for (const entry of await fs.readdir(dir, { withFileTypes: true })) {
      const full = path.join(dir, entry.name);
      if (entry.isSymbolicLink()) throw new Error(`Symbolic link refused: ${full}`);
      if (entry.isDirectory()) await visit(full);
      else if (entry.isFile()) {
        if (isEnvFile(entry.name)) {
          skipped.push(full);
          continue;
        }
        out.push(path.relative(root, full));
      } else throw new Error(`Unsupported file type: ${full}`);
    }
  }
  await visit(root);
  return out.sort();
}

export function sha256File(file) {
  return new Promise((resolve, reject) => {
    const hash = createHash("sha256");
    createReadStream(file)
      .on("data", (chunk) => hash.update(chunk))
      .on("error", reject)
      .on("end", () => resolve(hash.digest("hex")));
  });
}

async function exists(p) {
  try {
    await fs.stat(p);
    return true;
  } catch {
    return false;
  }
}

/**
 * Copies DATA_DIR (as "data/") and any outside paths (as "extra-N/") into a
 * new dated folder. Refuses an existing folder, a folder inside the project,
 * and checks every copy by checksum.
 */
export async function backup({ sources, destRoot, now = new Date() }) {
  const destAbs = path.resolve(destRoot);
  if (isInside(destAbs, PROJECT_ROOT)) {
    throw new Error(`Refusing to back up inside the project: ${destAbs}`);
  }
  if (!(await exists(sources.dataDir))) throw new Error(`Data folder not found: ${sources.dataDir}`);

  const skipped = [];
  const plan = []; // { from, rel }
  for (const rel of await walk(sources.dataDir, skipped)) {
    plan.push({ from: path.join(sources.dataDir, rel), rel: path.posix.join("data", rel.split(path.sep).join("/")) });
  }
  for (let i = 0; i < sources.extras.length; i++) {
    const src = sources.extras[i];
    const st = await fs.stat(src);
    if (st.isDirectory()) {
      for (const rel of await walk(src, skipped)) {
        plan.push({ from: path.join(src, rel), rel: `extra-${i + 1}/${rel.split(path.sep).join("/")}` });
      }
    } else {
      plan.push({ from: src, rel: `extra-${i + 1}/${path.basename(src)}` });
    }
  }

  await fs.mkdir(destAbs, { recursive: true });
  const dest = path.join(destAbs, `growth-data-${stamp(now)}`);
  await fs.mkdir(dest); // no recursive: fails if an older backup with this name exists

  const files = [];
  for (const item of plan) {
    const target = path.join(dest, item.rel);
    await fs.mkdir(path.dirname(target), { recursive: true });
    await fs.copyFile(item.from, target);
    const [srcHash, dstHash] = [await sha256File(item.from), await sha256File(target)];
    if (srcHash !== dstHash) throw new Error(`Checksum mismatch after copy: ${item.rel}`);
    const { size } = await fs.stat(target);
    files.push({ path: item.rel, bytes: size, sha256: dstHash });
  }

  const manifest = {
    createdAt: now.toISOString(),
    sources: { dataDir: sources.dataDir, extras: sources.extras },
    skippedEnvFiles: skipped.map((f) => path.relative(sources.dataDir, f)),
    notIncluded: ["MongoDB users (if USER_DB_TYPE=mongo)", ".env and .env.local files", "Anything outside the listed folders"],
    files,
  };
  await fs.writeFile(path.join(dest, MANIFEST), JSON.stringify(manifest, null, 2) + "\n");
  return { dest, count: files.length, bytes: files.reduce((n, f) => n + f.bytes, 0), skipped: manifest.skippedEnvFiles };
}

/** Re-hashes every file listed in the manifest. Also reports extra files not listed. */
export async function verify(backupDir) {
  const manifest = JSON.parse(await fs.readFile(path.join(backupDir, MANIFEST), "utf8"));
  const problems = [];
  for (const f of manifest.files) {
    const p = path.join(backupDir, f.path);
    if (!(await exists(p))) {
      problems.push(`missing: ${f.path}`);
      continue;
    }
    if ((await sha256File(p)) !== f.sha256) problems.push(`checksum differs: ${f.path}`);
  }
  const listed = new Set(manifest.files.map((f) => f.path));
  const actual = await walk(backupDir, []);
  for (const rel of actual) {
    const key = rel.split(path.sep).join("/");
    if (key !== MANIFEST && !listed.has(key)) problems.push(`not in manifest: ${key}`);
  }
  return { ok: problems.length === 0, problems, count: manifest.files.length };
}

/** Restores into a new or empty folder only, then verifies the copy. */
export async function restore({ backupDir, target }) {
  const check = await verify(backupDir);
  if (!check.ok) throw new Error(`Backup failed verification: ${check.problems.join("; ")}`);
  const targetAbs = path.resolve(target);
  if (await exists(targetAbs)) {
    const entries = await fs.readdir(targetAbs);
    if (entries.length > 0) throw new Error(`Restore target is not empty: ${targetAbs}`);
  } else {
    await fs.mkdir(targetAbs, { recursive: true });
  }
  const manifest = JSON.parse(await fs.readFile(path.join(backupDir, MANIFEST), "utf8"));
  for (const f of manifest.files) {
    const out = path.join(targetAbs, f.path);
    await fs.mkdir(path.dirname(out), { recursive: true });
    await fs.copyFile(path.join(backupDir, f.path), out);
  }
  const problems = [];
  for (const f of manifest.files) {
    if ((await sha256File(path.join(targetAbs, f.path))) !== f.sha256) problems.push(f.path);
  }
  if (problems.length) throw new Error(`Restored copy differs: ${problems.join("; ")}`);
  return { target: targetAbs, count: manifest.files.length };
}

function argValue(args, flag) {
  const i = args.indexOf(flag);
  return i >= 0 ? args[i + 1] : undefined;
}

async function main(argv) {
  const [cmd, ...rest] = argv;
  if (cmd === "backup") {
    const to = argValue(rest, "--to");
    if (!to) throw new Error("Usage: backup --to <folder outside the project>");
    const sources = resolveSources();
    console.log(`Data folder: ${sources.dataDir}`);
    for (const e of sources.extras) console.log(`Extra location: ${e}`);
    console.log("Stop the app first. Users in MongoDB are not included.");
    const r = await backup({ sources, destRoot: to });
    console.log(`Backed up ${r.count} files (${r.bytes} bytes) to ${r.dest}`);
    if (r.skipped.length) console.log(`Left out .env files: ${r.skipped.join(", ")}`);
  } else if (cmd === "verify") {
    const r = await verify(rest[0]);
    console.log(r.ok ? `OK: ${r.count} files match` : `PROBLEMS:\n${r.problems.join("\n")}`);
    if (!r.ok) process.exitCode = 1;
  } else if (cmd === "restore") {
    const to = argValue(rest, "--to");
    if (!rest[0] || !to) throw new Error("Usage: restore <backup-folder> --to <new empty folder>");
    const r = await restore({ backupDir: rest[0], target: to });
    console.log(`Restored ${r.count} files to ${r.target} and checked them`);
  } else {
    console.log("Commands: backup --to <dir> | verify <backup> | restore <backup> --to <new dir>");
    process.exitCode = 1;
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  main(process.argv.slice(2)).catch((err) => {
    console.error(`Error: ${err.message}`);
    process.exitCode = 1;
  });
}
