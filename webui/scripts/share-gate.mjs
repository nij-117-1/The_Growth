// scripts/share-gate.mjs
/**
 * Login gate in front of the app, used only when sharing over a public tunnel.
 *
 * Why it exists: it keeps strangers who find the tunnel address away from the app. A visitor
 * needs HTTP Basic auth with a tester login from TESTERS_FILE, and then signs in to the app
 * with their own username and password.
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

/** Reads `username:password` lines. Passwords must not contain ':'. */
function loadTesters() {
  const testers = new Map();
  for (const raw of fs.readFileSync(TESTERS_FILE, "utf8").split("\n")) {
    const line = raw.trim();
    if (!line || line.startsWith("#")) continue;
    const [user, pass] = line.split(":");
    if (!user || !pass) continue;
    testers.set(user, pass);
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

  const known = testers.get(user);
  // Compare against a dummy value for unknown users so timing does not reveal names.
  const expected = Buffer.from(known ?? "x".repeat(16));
  const given = Buffer.from(pass);
  const same = given.length === expected.length && crypto.timingSafeEqual(given, expected);
  return known !== undefined && same;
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
  if (!authenticate(req, testers)) return deny(res);

  const headers = { ...req.headers };
  // The tester login belongs to the gate, not to the app.
  delete headers.authorization;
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
