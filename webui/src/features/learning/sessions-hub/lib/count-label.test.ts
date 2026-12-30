// src/features/learning/sessions-hub/lib/count-label.test.ts
/**
 * Plain-Node checks for countLabel. Run from webui/:
 *   node -e "require('jiti')(process.cwd())('./src/features/learning/sessions-hub/lib/count-label.test.ts')"
 */
import assert from "node:assert/strict";
import { countLabel } from "./count-label";

assert.equal(countLabel(1, "level"), "1 level");
assert.equal(countLabel(0, "level"), "0 levels");
assert.equal(countLabel(3, "level"), "3 levels");
assert.equal(countLabel(1, "root skill"), "1 root skill");
assert.equal(countLabel(5, "root skill"), "5 root skills");
assert.equal(countLabel(2, "person", "people"), "2 people");
assert.equal(countLabel(1, "person", "people"), "1 person");

console.log("count-label: ok");
