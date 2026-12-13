// scripts/share-gate.mjs
/**
 * Login gate in front of the app, used only when sharing over a public tunnel.
 *
 * Why it exists: the app trusts identity headers such as `x-authentik-username`.
 * Behind a public tunnel, any visitor could send those headers and sign in as
 * any user, including admin. This gate:
 *   1. requires HTTP Basic auth with a tester login from TESTERS_FILE,
 *   2. removes every incoming identity header,
 *   3. sets the identity headers itself, from the tester login only.
 *
 * It listens on 127.0.0.1 only, so the tunnel is the only way in.
 * No dependencies: Node built-ins only.
 */

import http from "node:http";
import fs from "node:fs";
import crypto from "node:crypto";

const SHARE_PORT = Number(process.env.SHARE_PORT || 8787);
const APP_PORT = Number(process.env.APP_PORT || 3994);
const TESTERS_FILE = process.env.TESTERS_FILE || ".share-testers";

// Header names the app reads for identity (defaults match auth-guard.ts).
const IDENTITY_HEADERS = new Set(
  [
    process.env.NEXT_PUBLIC_AUTH_USER_HEADER || "x-authentik-username",
    process.env.NEXT_PUBLIC_AUTH_EMAIL_HEADER || "x-authentik-email",
    process.env.NEXT_PUBLIC_AUTH_GROUPS_HEADER || "x-authentik-groups",
    "authorization",
  ].map((h) => h.toLowerCase())
);

function isStripped(name) {
  return IDENTITY_HEADERS.has(name) || name.startsWith("x-authentik-");
}

/** Reads `username:password[:group1,group2]` lines. Passwords must not contain ':'. */
function loadTesters() {
  const testers = new Map();
  for (const raw of fs.readFileSync(TESTERS_FILE, "utf8").split("\n")) {
    const line = raw.trim();
    if (!line || line.startsWith("#")) continue;
    const [user, pass, groups = ""] = line.split(":");
    if (!user || !pass) continue;
    testers.set(user, {
      pass,
      groups: groups.split(",").map((g) => g.trim()).filter(Boolean),
    });
  }
  return testers;
}

function authenticate(req, testers) {
  const header = req.headers.authorization || "";
  if (!header.startsWith("Basic ")) return null;
  const decoded = Buffer.from(header.slice(6), "base64").toString("utf8");
  const sep = decoded.indexOf(":");
  if (sep < 0) return null;
  const user = decoded.slice(0, sep);
  const pass = decoded.slice(sep + 1);

  const tester = testers.get(user);
  // Compare against a dummy value for unknown users so timing does not reveal names.
  const expected = Buffer.from(tester ? tester.pass : "x".repeat(16));
  const given = Buffer.from(pass);
  const same = given.length === expected.length && crypto.timingSafeEqual(given, expected);
  return tester && same ? { user, groups: tester.groups } : null;
}

function deny(res) {
  res.writeHead(401, {
    "WWW-Authenticate": 'Basic realm="Growth test", charset="UTF-8"',
    "Content-Type": "text/plain; charset=utf-8",
    "Cache-Control": "no-store",
  });
  res.end("Sign in with your tester login.\n");
}

if (!fs.existsSync(TESTERS_FILE)) {
  console.error(`[share-gate] Missing ${TESTERS_FILE}. Create it first.`);
  process.exit(1);
}

const server = http.createServer((req, res) => {
  const testers = loadTesters();
  const who = authenticate(req, testers);
  if (!who) return deny(res);

  const headers = {};
  for (const [name, value] of Object.entries(req.headers)) {
    if (!isStripped(name)) headers[name] = value;
  }
  // Identity comes only from the tester login.
  headers["x-authentik-username"] = who.user;
  headers["x-authentik-email"] = `${who.user}@share.local`;
  headers["x-authentik-groups"] = who.groups.join(",");
  headers["x-forwarded-for"] = req.socket.remoteAddress || "";
  headers.host = `127.0.0.1:${APP_PORT}`;

  const upstream = http.request(
    { host: "127.0.0.1", port: APP_PORT, method: req.method, path: req.url, headers },
    (upRes) => {
      res.writeHead(upRes.statusCode || 502, upRes.headers);
      upRes.pipe(res); // streamed, so generated text shows up as it is produced
    }
  );
  upstream.on("error", () => {
    if (!res.headersSent) {
      res.writeHead(502, { "Content-Type": "text/plain; charset=utf-8" });
    }
    res.end("The app is not running on the server.\n");
  });
  req.pipe(upstream);
});

server.listen(SHARE_PORT, "127.0.0.1", () => {
  console.log(`[share-gate] listening on 127.0.0.1:${SHARE_PORT} -> app :${APP_PORT}`);
});
