/**
 * An agent's instructions seen as cards. The instructions text stays the only thing stored:
 * each card is a "## Heading" section of it. Sections that match no card, and text before the
 * first heading, are kept in place as extra cards, so nothing is lost. Pure.
 */

export const DECK_CARDS = [
  { id: "role", heading: "Role", title: "Who it is", hint: "Its job and the person it helps.", placeholder: "You are a patient maths tutor for teenagers." },
  { id: "goal", heading: "Goal", title: "Goal", hint: "What a good conversation achieves.", placeholder: "Help the learner solve the problem themselves." },
  { id: "style", heading: "Style", title: "Voice", hint: "Personality, tone, and length of replies.", placeholder: "Warm and brief. One question at a time." },
  { id: "rules", heading: "Rules", title: "Rules", hint: "What it always does.", placeholder: "- Give a hint before the answer." },
  { id: "never", heading: "Never", title: "Never", hint: "What it must not do.", placeholder: "- Never make the learner feel slow." },
  { id: "examples", heading: "Examples", title: "Examples", hint: "A sample question and a good reply.", placeholder: "User: I don't get fractions.\nYou: Let's cut a pizza. How many slices?" },
] as const;

export type CardId = (typeof DECK_CARDS)[number]["id"];

export interface DeckSection {
  /** The card this section belongs to, or null for text that matches none. */
  id: CardId | null;
  /** The heading as written, or null for text before the first heading. */
  heading: string | null;
  body: string;
}

const FENCE = /^\s*(```|~~~)/;
const HEADING = /^##[ \t]+(.+?)[ \t]*$/;

function cardFor(heading: string): CardId | null {
  const wanted = heading.toLowerCase();
  return DECK_CARDS.find((card) => card.heading.toLowerCase() === wanted)?.id ?? null;
}

export function parseDeck(instructions: string): DeckSection[] {
  const sections: DeckSection[] = [];
  const taken = new Set<CardId>();
  let heading: string | null = null;
  let lines: string[] = [];
  let fenced = false;

  function flush() {
    const body = lines.join("\n").replace(/^\n+|\s+$/g, "");
    lines = [];
    if (heading === null && !body) return;
    const match = heading === null ? null : cardFor(heading);
    // A repeated heading stays a card of its own rather than being merged.
    const id = match && !taken.has(match) ? match : null;
    if (id) taken.add(id);
    sections.push({ id, heading, body });
  }

  for (const line of instructions.replace(/\r\n/g, "\n").split("\n")) {
    if (FENCE.test(line)) fenced = !fenced;
    const next = fenced ? null : HEADING.exec(line);
    if (next) {
      flush();
      heading = next[1];
    } else {
      lines.push(line);
    }
  }
  flush();
  return sections;
}

/** "## " inside a card would split it on the next load, so it moves one level down. */
function demoteHeadings(body: string): string {
  let fenced = false;
  return body
    .split("\n")
    .map((line) => {
      if (FENCE.test(line)) fenced = !fenced;
      return !fenced && HEADING.test(line) ? `#${line}` : line;
    })
    .join("\n");
}

/** Empty cards are left out of the text. */
export function compileDeck(sections: readonly DeckSection[]): string {
  return sections
    .flatMap(({ heading, body }) => {
      const text = demoteHeadings(body.replace(/^\n+|\s+$/g, ""));
      if (!text) return [];
      return [heading === null ? text : `## ${heading}\n${text}`];
    })
    .join("\n\n");
}

export function cardBody(sections: readonly DeckSection[], id: CardId): string {
  return sections.find((section) => section.id === id)?.body ?? "";
}

/** Sets a card's text. A new card goes before the first card that comes after it in the deck. */
export function setCard(sections: readonly DeckSection[], id: CardId, body: string): DeckSection[] {
  if (sections.some((section) => section.id === id)) {
    return sections.map((section) => (section.id === id ? { ...section, body } : section));
  }
  const order = DECK_CARDS.map((card) => card.id);
  const card = DECK_CARDS[order.indexOf(id)];
  const after = sections.findIndex((section) => section.id !== null && order.indexOf(section.id) > order.indexOf(id));
  const at = after < 0 ? sections.length : after;
  return [...sections.slice(0, at), { id, heading: card.heading, body }, ...sections.slice(at)];
}
