/**
 * Pure rules that keep the crux intact as a story grows. The model writes the prose; these
 * functions decide what is kept:
 *   - facts are only ever appended, never rewritten by a later chapter
 *   - an entity keeps the story persona it got first
 *   - links must join known entities
 *   - each fact is checked against the story text
 */
import type { Chapter, Entity, Fact, Link, StoryThread } from "../types";

/** Matching key for a term: case, punctuation, spacing and a plural "s" are ignored. */
export function entityKey(name: string): string {
  const key = name.toLowerCase().replace(/[^\p{L}\p{N}+#]+/gu, "");
  return key.length > 3 && key.endsWith("s") && !key.endsWith("ss") ? key.slice(0, -1) : key;
}

function plain(text: string): string {
  return text
    .toLowerCase()
    .replace(/[*_`"'“”‘’]/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

export function quoteInStory(quote: string, narrative: string): boolean {
  const needle = plain(quote).replace(/[.!?…]+$/, "");
  return needle.length >= 8 && plain(narrative).includes(needle);
}

/** Every entity in the thread, in order of first appearance. */
export function cast(chapters: readonly Chapter[]): Entity[] {
  const seen = new Map<string, Entity>();
  for (const chapter of chapters) {
    for (const entity of chapter.entities) {
      if (!seen.has(entityKey(entity.name))) seen.set(entityKey(entity.name), entity);
    }
  }
  return [...seen.values()];
}

export interface DraftCrux {
  narrative: string;
  facts: { fact: string; story_quote: string }[];
  entities: Entity[];
  links: Link[];
}

/**
 * Why a model draft cannot join the story, or an empty list. Used to make the model retry.
 */
export function draftProblems(draft: DraftCrux, prior: readonly Chapter[]): string[] {
  const problems: string[] = [];
  const old = cast(prior);
  const oldKeys = new Set(old.map((e) => entityKey(e.name)));
  const newKeys = new Set(draft.entities.map((e) => entityKey(e.name)).filter((k) => !oldKeys.has(k)));
  const known = (name: string) => oldKeys.has(entityKey(name)) || newKeys.has(entityKey(name));

  const unknown = draft.links.flatMap((l) => [l.from, l.to]).filter((name) => !known(name));
  if (unknown.length) problems.push(`links name unknown entities: ${[...new Set(unknown)].join(", ")}`);

  if (old.length) {
    const joins = (a: string, b: string) => oldKeys.has(entityKey(a)) && newKeys.has(entityKey(b));
    if (newKeys.size && !draft.links.some((l) => joins(l.from, l.to) || joins(l.to, l.from))) {
      problems.push("no link joins a new entity to an earlier one");
    }
    const story = plain(draft.narrative);
    if (!old.some((e) => story.includes(plain(e.persona)))) {
      problems.push("the narrative does not bring back any earlier character by its persona name");
    }
  }
  return problems;
}

export function sealFacts(facts: DraftCrux["facts"], narrative: string): Fact[] {
  return facts.map(({ fact, story_quote }) => ({ fact, quote: story_quote, inStory: quoteInStory(story_quote, narrative) }));
}

/** Keeps only entities that are new to the thread, once each. */
export function newEntities(draft: readonly Entity[], prior: readonly Chapter[]): Entity[] {
  const seen = new Set(cast(prior).map((e) => entityKey(e.name)));
  return draft.filter((entity) => {
    const key = entityKey(entity.name);
    if (!key || seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

/** Rewrites link endpoints to the thread's canonical names and drops links that match nothing. */
export function sealLinks(links: readonly Link[], entities: readonly Entity[]): Link[] {
  const names = new Map(entities.map((e) => [entityKey(e.name), e.name]));
  return links.flatMap((link) => {
    const from = names.get(entityKey(link.from));
    const to = names.get(entityKey(link.to));
    return from && to && from !== to ? [{ ...link, from, to }] : [];
  });
}

export function threadMarkdown(thread: StoryThread): string {
  const chapters = thread.chapters.map((chapter, index) =>
    [
      `## ${index + 1}. ${chapter.title} (${chapter.topic})`,
      `_${chapter.bridge}_`,
      chapter.narrative,
      "### Key facts",
      chapter.facts.map((f) => `- ${f.fact}`).join("\n"),
      "### Connections",
      chapter.links.map((l) => `- ${l.from} → ${l.relation} → ${l.to}: ${l.why}`).join("\n"),
    ].join("\n\n"),
  );
  const characters = cast(thread.chapters).map((e) => `- **${e.persona}** = ${e.name}: ${e.meaning}`);
  return [`# ${thread.title}`, "AI-generated. Check facts against a trusted source.", "## Cast", characters.join("\n"), ...chapters].join("\n\n");
}
