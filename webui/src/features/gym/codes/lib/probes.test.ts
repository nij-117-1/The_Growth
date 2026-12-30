import assert from "node:assert/strict";
import { test } from "node:test";
import { encrypt, type CodeKind } from "./ciphers";
import { probe, type Probe } from "./probes";

test("the matching test reads each kind of code Signal Desk uses", () => {
  const cases: [CodeKind, Probe, string][] = [
    ["reversed", "reverse", "HOLD THE DOOR"],
    ["first-letters", "initials", "DELAY"],
    ["atbash", "mirror", "HOLD THE DOOR"],
    ["caesar", "shift", "HOLD THE DOOR"],
  ];
  for (const [kind, id, plaintext] of cases) {
    assert.equal(probe(id, encrypt({ kind, plaintext, shift: 7 }), 7), plaintext, kind);
  }
});

test("numbers become letters only when the whole run fits the alphabet", () => {
  assert.equal(probe("numbers", "8-15-12-4 / 9-20"), "HOLD / IT");
  assert.equal(probe("numbers", "Parts 41-33-58 at bay 3."), "Parts 41-33-58 at bay C.");
});

test("first letters of a single line are taken word by word", () => {
  assert.equal(probe("initials", "Keep every yard"), "Key");
});
