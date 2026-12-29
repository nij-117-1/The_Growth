// Starts the built webui on a test port with a fresh, fake data folder.
// - Seeds one fake account per manifest entry (see scripts/make-manifest.mjs), all with TEST_PASSWORD.
// - Uses dummy secrets and a temp DATA_DIR. The app's real data folder is never touched.
// Run from test_setup/ after `npx next build` in webui/:  node scripts/start-app.mjs
import { mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { randomBytes } from "node:crypto";
import { spawn } from "node:child_process";
import { createRequire } from "node:module";
import path from "node:path";
import { TEST_PASSWORD } from "../e2e/support/constants.mjs";

// test_setup/ sits inside The_Growth/, so webui/ is two levels up from this script.
const scriptDir = path.dirname(new URL(import.meta.url).pathname);
const WEBUI = process.env.WEBUI_DIR ?? path.resolve(scriptDir, "..", "..", "webui");
const PORT = process.env.E2E_PORT ?? "8110";
const DATA_DIR = process.env.E2E_DATA_DIR ?? "/tmp/opencode/e2e-data";

const webuiRequire = createRequire(path.join(WEBUI, "package.json"));
const bcrypt = webuiRequire("bcrypt");

const manifest = JSON.parse(readFileSync(path.resolve("e2e/manifest.json"), "utf8"));

// A fresh folder each start, so no earlier test data is left behind.
rmSync(DATA_DIR, { recursive: true, force: true });
mkdirSync(DATA_DIR, { recursive: true });

const passwordHash = await bcrypt.hash(TEST_PASSWORD, 4);
const createdAt = "2026-01-01T00:00:00.000Z";
const users = manifest.entries.map((e) => ({
  username: e.user,
  email: `${e.user}@example.com`,
  passwordHash,
  roles: [e.role],
  active: true,
  createdAt,
}));
writeFileSync(path.join(DATA_DIR, "users.json"), JSON.stringify(users, null, 2));
console.log(`seeded ${users.length} fake accounts in ${DATA_DIR}`);

const env = {
  ...process.env,
  NODE_ENV: "production",
  DATA_DIR,
  USERS_JSON_PATH: path.join(DATA_DIR, "users.json"),
  USER_DB_TYPE: "json",
  JWT_SECRET: randomBytes(32).toString("hex"),
  AI_ENCRYPTION_KEY: randomBytes(32).toString("base64"),
  BCRYPT_ROUNDS: "4",
  // Dummy model keys so pages do not complain; no request leaves the machine in these tests.
  OPENAI_API_KEY: "test-dummy",
  ANTHROPIC_API_KEY: "test-dummy",
};

const child = spawn("npx", ["next", "start", "-p", PORT, "-H", "127.0.0.1"], { cwd: WEBUI, env, stdio: "inherit" });
child.on("exit", (code) => process.exit(code ?? 0));
for (const sig of ["SIGINT", "SIGTERM"]) process.on(sig, () => child.kill(sig));
