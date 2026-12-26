// src/features/learning/topic-of-the-day/lib/library.test.ts
// Run from webui/: node -e "require('jiti')(process.cwd(), { alias: { '@': process.cwd() + '/src' } })('./src/features/learning/topic-of-the-day/lib/library.test.ts')"
import assert from "node:assert/strict";
import { addBroadTopic, EMPTY_TOPIC_LIBRARY, renameBroadTopic, sanitizeLibrary, setBroadPersona } from "./library";

const persona = { persona: "A patient biology teacher", systemPrompt: "You are a patient biology teacher." };

// A new broader topic keeps the persona it was made with.
{
  const library = addBroadTopic(EMPTY_TOPIC_LIBRARY, "Biology", "subject-1", persona);
  assert.equal(library.broadTopics[0].persona, persona.persona);
  assert.equal(library.broadTopics[0].systemPrompt, persona.systemPrompt);
  assert.equal(library.broadTopics[0].masterSubjectId, "subject-1");
}

// Without a persona (the model call failed), the broader topic is still added.
{
  const library = addBroadTopic(EMPTY_TOPIC_LIBRARY, "Biology", "subject-1", null);
  assert.equal(library.broadTopics.length, 1);
  assert.equal(library.broadTopics[0].systemPrompt, undefined);
}

// A rename clears the persona, so it is written again for the new name.
{
  const made = addBroadTopic(EMPTY_TOPIC_LIBRARY, "Biology", "subject-1", persona);
  const renamed = renameBroadTopic(made, made.broadTopics[0].id, "Cell biology");
  assert.equal(renamed.broadTopics[0].name, "Cell biology");
  assert.equal(renamed.broadTopics[0].persona, undefined);
  assert.equal(renamed.broadTopics[0].systemPrompt, undefined);
}

// setBroadPersona fills in a missing persona and leaves other broader topics alone.
{
  const first = addBroadTopic(EMPTY_TOPIC_LIBRARY, "Biology", "subject-1");
  const second = addBroadTopic(first, "Chemistry", "subject-1");
  const filled = setBroadPersona(second, second.broadTopics[0].id, persona);
  assert.equal(filled.broadTopics[0].systemPrompt, persona.systemPrompt);
  assert.equal(filled.broadTopics[1].systemPrompt, undefined);
}

// Sanitizing keeps a saved persona, and drops empty strings.
{
  const id = "broad-1";
  const clean = sanitizeLibrary({
    broadTopics: [
      { id, name: "Biology", persona: persona.persona, systemPrompt: persona.systemPrompt },
      { id: "broad-2", name: "Chemistry", persona: "", systemPrompt: "" },
    ],
    topics: [],
  });
  assert.equal(clean.broadTopics[0].systemPrompt, persona.systemPrompt);
  assert.equal(clean.broadTopics[1].persona, undefined);
  assert.equal(clean.broadTopics[1].systemPrompt, undefined);
}

console.log("library tests passed");
