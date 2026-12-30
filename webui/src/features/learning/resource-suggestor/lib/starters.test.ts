// src/features/learning/resource-suggestor/lib/starters.test.ts
/** Run: node -e "require('jiti')(process.cwd())('./src/features/learning/resource-suggestor/lib/starters.test.ts')" from webui/ */
import { test } from "node:test";
import assert from "node:assert/strict";
import { RESOURCE_STARTERS } from "./starters";
import { formatOptions } from "./options";
import { ResourceSuggestorFormSchema } from "../types";

test("there are at least three example starts with unique ids", () => {
  assert.ok(RESOURCE_STARTERS.length >= 3);
  const ids = new Set(RESOURCE_STARTERS.map((s) => s.id));
  assert.equal(ids.size, RESOURCE_STARTERS.length);
});

test("every example passes the form schema, so pressing it gives a valid form", () => {
  for (const starter of RESOURCE_STARTERS) {
    const parsed = ResourceSuggestorFormSchema.safeParse({
      background_subject: starter.background_subject,
      target_topic: starter.target_topic,
      preferred_format: starter.preferred_format,
      additional_preferences: "",
      search_mode: "web",
    });
    assert.ok(parsed.success, `${starter.id} must pass the form schema`);
  }
});

test("every example format is one the format picker offers", () => {
  const offered = new Set(formatOptions.map((o) => o.value));
  for (const starter of RESOURCE_STARTERS) {
    assert.ok(offered.has(starter.preferred_format), `${starter.id} format must be in formatOptions`);
  }
});
