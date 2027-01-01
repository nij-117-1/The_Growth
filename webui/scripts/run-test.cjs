#!/usr/bin/env node
/* eslint-disable @typescript-eslint/no-require-imports -- plain CommonJS on purpose: it patches the module loader before anything else loads. */
// Runs one *.test.ts file with jiti, the same way as `require('jiti')(process.cwd())(file)`.
// `server-only` only exists inside Next.js, so it is replaced with an empty module for tests.
// Usage (from webui/): node scripts/run-test.cjs src/features/path/to/file.test.ts
const path = require("path");
const Module = require("module");

const stub = path.join(__dirname, "test-support", "server-only.cjs");
const resolveFilename = Module._resolveFilename;
Module._resolveFilename = function (request, ...rest) {
  if (request === "server-only") return stub;
  return resolveFilename.call(this, request, ...rest);
};

const file = process.argv[2];
if (!file) {
  console.error("Usage: node scripts/run-test.cjs <file.test.ts>");
  process.exit(2);
}
// The "@/" alias is the tsconfig path "@/*" -> "src/*".
const src = path.resolve(process.cwd(), "src");
require("jiti")(process.cwd(), { alias: { "@": src } })(path.resolve(file));
