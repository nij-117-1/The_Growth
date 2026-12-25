/** Server-only model call that writes the next chapter of a story thread. */
import "server-only";
import { z } from "zod";
import { getLlmForCurrentUser } from "@/features/ai/lib/llm";
import { runStructured } from "@/features/learning/lib/structured";
import { newSeed } from "@/lib/seed";
import type { Chapter } from "../types";
import { cast, draftProblems, newEntities, sealFacts, sealLinks } from "./ledger";

const INSTRUCTIONS = `You are a storyteller who is also a precise technical teacher. You teach one topic per chapter of one continuing story, so the reader remembers the real facts.

Rules:
- Accuracy comes first. A metaphor must never change how the real thing behaves. If unsure of a fact, leave it out.
- When source notes are given, take the facts from the notes. Keep numbers, names and conditions exact.
- Never contradict or restate differently any earlier fact. Keep every earlier character as the same thing.
- From chapter 2 on, open from where the story stands, bring back at least one earlier character by its exact persona name, and show the cause that leads to the new topic.
- When the topic is a subtopic of an earlier chapter, deepen that chapter's part of the story.
- Put the real term in **bold** the first time its character appears.
- Narrative: 180 to 350 words of plain Markdown paragraphs, no headings. Show cause and effect: what happens, and why it forces the next thing.

Fields:
- plan: how this topic attaches to the story and which causal chain it shows. Write this first.
- thread_title: a short name for the whole story.
- chapter_title: short.
- bridge: one plain sentence, without metaphor, saying how this topic connects to what came before (for chapter 1, why it matters).
- facts: 3 to 7 real facts, plainly worded without metaphor. story_quote is one sentence copied character for character from your narrative that carries the fact.
- entities: the key terms of this chapter. name is the real term; persona is its short character or object name in the story (1 to 3 words) and must appear in the narrative. For an earlier entity, copy its name and persona exactly.
- links: 2 to 6 causal or structural connections between entity names, each with a short verb phrase (relation) and why. From chapter 2 on, at least one must join a new entity to an earlier one.
- questions: 2 to 4 recall questions that test the facts and the connections, with short answers.
- next_topics: up to 4 natural subtopics or next topics.`;

const text = z.string().trim().min(1);

const DraftSchema = z.object({
  plan: text,
  thread_title: text,
  chapter_title: text,
  bridge: text,
  narrative: text,
  facts: z.array(z.object({ fact: text, story_quote: text })).min(2).max(8),
  entities: z.array(z.object({ name: text, kind: text, meaning: text, persona: text })).max(10),
  links: z.array(z.object({ from: text, relation: text, to: text, why: z.string() })).max(10),
  questions: z.array(z.object({ question: text, answer: text })).min(1).max(6),
  next_topics: z.array(text).max(6),
});

export interface ChapterRequest {
  topic: string;
  notes: string;
  style: string;
  threadTitle: string | null;
  prior: readonly Chapter[];
  parent: Chapter | null;
  correction?: string;
}

export async function generateChapter(request: ChapterRequest) {
  const { prior, parent } = request;
  const { client, modelName } = await getLlmForCurrentUser();
  const last = prior.at(-1);
  const bullet = (lines: string[]) => lines.join("\n");

  const result = await runStructured({
    client,
    modelName,
    instructions: INSTRUCTIONS,
    sections: [
      { label: "Variation seed", value: newSeed("story") },
      { label: "Story style", value: request.style },
      { label: "Chapter number", value: String(prior.length + 1) },
      { label: "Story title so far", value: request.threadTitle },
      { label: "Cast so far (name | persona | meaning)", value: bullet(cast(prior).map((e) => `- ${e.name} | ${e.persona} | ${e.meaning}`)) },
      { label: "Facts already established", value: bullet(prior.flatMap((c, i) => c.facts.map((f) => `- (ch ${i + 1}) ${f.fact}`))) },
      { label: "Connections so far", value: bullet(prior.flatMap((c) => c.links.map((l) => `- ${l.from} ${l.relation} ${l.to}`))) },
      { label: "Previous chapter", value: last ? `${last.title}\n${last.narrative}` : null },
      { label: "This is a subtopic of", value: parent ? `${parent.title} (${parent.topic})\n${parent.narrative}` : null },
      { label: "Topic for this chapter", value: request.topic },
      { label: "Source notes", value: request.notes },
      { label: "Reader's correction of the last attempt", value: request.correction },
    ],
    schema: DraftSchema.superRefine((draft, ctx) => {
      for (const message of draftProblems(draft, prior)) ctx.addIssue({ code: "custom", message });
    }),
    toolName: "return_story_chapter",
    toolDescription: "Return the next story chapter with its facts, entities, connections and recall questions.",
    temperature: 0.7,
    maxAttempts: 3,
  });
  if (!result.ok) throw new Error(`The chapter could not be written. ${result.error}`);

  const draft = result.data;
  const entities = newEntities(draft.entities, prior);
  return {
    threadTitle: draft.thread_title,
    chapter: {
      id: crypto.randomUUID(),
      parentId: parent?.id ?? null,
      topic: request.topic,
      notes: request.notes,
      title: draft.chapter_title,
      bridge: draft.bridge,
      narrative: draft.narrative,
      facts: sealFacts(draft.facts, draft.narrative),
      entities,
      links: sealLinks(draft.links, [...cast(prior), ...entities]),
      questions: draft.questions,
      nextTopics: draft.next_topics.slice(0, 4),
      createdAt: new Date().toISOString(),
    } satisfies Chapter,
  };
}
